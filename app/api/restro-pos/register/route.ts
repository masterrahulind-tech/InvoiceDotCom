import { NextRequest, NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { cookies } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  AUTH_COOKIE_NAME,
  buildAuthCookieOptions,
  createSession,
  getCurrentUser,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  evaluateRegistrationCoupon,
  resolveRegistrationPlanPricing,
  verifyRazorpaySignature,
} from "@/lib/razorpay-register";
import { recordTelemetry } from "@/lib/telemetry";

const directRegisterSchema = z.object({
  // Account fields (required only if not already logged in)
  fullName: z.string().trim().min(2, "Full name is required").max(120).optional(),
  identifier: z.string().trim().min(5, "Valid email or mobile is required").max(160).optional(),
  password: z.string().min(8, "Password must be at least 8 characters").max(128).optional(),

  // Restaurant & Outlet fields
  restaurantName: z.string().trim().min(2, "Restaurant name is required").max(160),
  outletType: z.string().trim().max(60).optional().default("Restaurant & Dine-In"),
  entityType: z.string().trim().min(2).max(60).optional().default("proprietorship"),
  gstStatus: z.enum(["registered", "unregistered", "composition"]).default("unregistered"),
  gstin: z.string().trim().max(20).optional().nullable(),
  stateCode: z.string().trim().max(5).optional().default("27"),
  fssaiNumber: z.string().trim().max(30).optional().nullable(),
  upiId: z.string().trim().max(120).optional().nullable(),
  address: z.string().trim().max(400).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),

  // Subscription selection & Razorpay payment proof (required for paid plans)
  planId: z.string().trim().optional().default("free"),
  billingCycle: z.enum(["monthly", "yearly"]).optional().default("monthly"),
  couponCode: z.string().trim().optional(),
  razorpay_order_id: z.string().trim().optional(),
  razorpay_payment_id: z.string().trim().optional(),
  razorpay_signature: z.string().trim().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const ipLimit = checkRateLimit(`restro-reg:ip:${ip}`, 10, 60 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
      );
    }

    const body = await req.json();
    const parsed = directRegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please check your details", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const cleanUpi = d.upiId ? d.upiId.trim() : null;
    if (cleanUpi && !/^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/.test(cleanUpi)) {
      return NextResponse.json(
        { error: "Please enter a valid UPI ID (e.g. restaurant@okaxis)." },
        { status: 400 }
      );
    }

    const existingSessionUser = await getCurrentUser();
    let targetUserId = existingSessionUser?.id ?? null;
    let sessionIdentifier =
      existingSessionUser?.email || existingSessionUser?.phone || "";
    let sessionName = existingSessionUser?.name || "";
    let pendingNewUser: {
      name: string;
      email: string | null;
      phone: string | null;
      passwordHash: string;
      cleanId: string;
    } | null = null;

    if (!targetUserId) {
      if (!d.fullName || !d.identifier || !d.password) {
        return NextResponse.json(
          { error: "Full name, email/mobile, and password (8+ chars) are required." },
          { status: 400 }
        );
      }

      const rawId = d.identifier.trim();
      const isEmail = rawId.includes("@");
      const cleanId = isEmail ? rawId.toLowerCase() : rawId;

      if (isEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanId)) {
        return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
      }
      if (!isEmail && !/^\+?[0-9]{10,15}$/.test(cleanId)) {
        return NextResponse.json(
          { error: "Please enter a valid 10-digit mobile number or email." },
          { status: 400 }
        );
      }

      const duplicate = await prisma.user.findFirst({
        where: {
          OR: [
            { email: { equals: cleanId, mode: "insensitive" } },
            { phone: cleanId },
          ],
        },
        select: { id: true },
      });
      if (duplicate) {
        return NextResponse.json(
          {
            error: "This email or mobile is already registered. Redirecting to Login...",
            alreadyRegistered: true,
            redirectTo: "/login",
          },
          { status: 409 }
        );
      }

      const passwordHash = await hash(d.password, 12);
      pendingNewUser = {
        name: d.fullName.trim(),
        email: isEmail ? cleanId : null,
        phone: !isEmail ? cleanId : null,
        passwordHash,
        cleanId,
      };
      sessionIdentifier = cleanId;
      sessionName = d.fullName.trim();
    }

    if (existingSessionUser) {
      const existingBusiness = await prisma.businessProfile.findFirst({
        where: {
          userId: existingSessionUser.id,
          businessName: { equals: d.restaurantName.trim(), mode: "insensitive" },
          vertical: "restaurant",
        },
        select: { id: true },
      });
      if (existingBusiness) {
        return NextResponse.json(
          {
            error: "You already have a restaurant registered with this name.",
            alreadyRegistered: true,
            redirectTo: "/dashboard",
          },
          { status: 409 }
        );
      }
    }

    let freePlan = await prisma.subscriptionPlan.findFirst({
      where: { priceMonthly: 0, active: true },
      orderBy: { createdAt: "asc" },
    });
    if (!freePlan) {
      freePlan = await prisma.subscriptionPlan.create({
        data: {
          name: "Starter Free",
          priceMonthly: 0,
          priceYearly: 0,
          features: JSON.stringify(["POS Billing", "Tables & KOT", "Menu Manager"]),
          active: true,
        },
      });
    }

    let selectedPlan = freePlan;
    if (d.planId && d.planId !== "free" && d.planId !== freePlan.id) {
      const dbPlan = await prisma.subscriptionPlan.findFirst({
        where: { id: d.planId, active: true },
      });
      if (!dbPlan) {
        return NextResponse.json({ error: "Selected subscription plan not found." }, { status: 404 });
      }
      selectedPlan = dbPlan;
    }

    const planPricing = resolveRegistrationPlanPricing(selectedPlan, d.billingCycle);
    const couponEval = await evaluateRegistrationCoupon({
      couponCode: d.couponCode,
      vertical: "restaurant",
      planId: selectedPlan.id,
      planName: selectedPlan.name,
      baseAmount: planPricing.amount,
    });
    if (!couponEval.ok) {
      return NextResponse.json({ error: couponEval.error }, { status: couponEval.status });
    }
    const { finalAmount, discountAmount, coupon: appliedCoupon } = couponEval;
    const isPaidPlan = finalAmount > 0;

    if (isPaidPlan) {
      if (!d.razorpay_order_id || !d.razorpay_payment_id || !d.razorpay_signature) {
        return NextResponse.json(
          {
            requiresPayment: true,
            error: `Payment of ₹${finalAmount} is required to register with ${selectedPlan.name}.`,
          },
          { status: 402 }
        );
      }
      const validSig = verifyRazorpaySignature({
        orderId: d.razorpay_order_id,
        paymentId: d.razorpay_payment_id,
        signature: d.razorpay_signature,
      });
      if (!validSig) {
        return NextResponse.json(
          { error: "Payment signature verification failed. Please complete payment." },
          { status: 400 }
        );
      }
    }

    const cleanGstin =
      d.gstStatus !== "unregistered" && d.gstin ? d.gstin.trim().toUpperCase() : null;
    const defaultGstRate = d.gstStatus === "unregistered" ? 0 : d.gstStatus === "composition" ? 1 : 5;

    const result = await prisma.$transaction(async (tx) => {
      let ownerId = targetUserId;
      if (!ownerId && pendingNewUser) {
        const createdUser = await tx.user.create({
          data: {
            name: pendingNewUser.name,
            email: pendingNewUser.email,
            phone: pendingNewUser.phone,
            passwordHash: pendingNewUser.passwordHash,
          },
        });
        ownerId = createdUser.id;
      }

      const profile = await tx.businessProfile.create({
        data: {
          userId: ownerId!,
          businessName: d.restaurantName.trim(),
          businessType: d.entityType,
          vertical: "restaurant",
          gstin: cleanGstin,
          stateCode: d.stateCode || "27",
          address: d.address || null,
          upiId: cleanUpi,
          country: "India",
          currency: "INR",
          taxSystem: "GST",
          timeZone: "Asia/Kolkata",
          language: "English",
          isVerified: false,
          members: {
            create: {
              userId: ownerId!,
              role: "OWNER",
              status: "ACTIVE",
            },
          },
          branches: {
            create: {
              name: "Main Outlet",
              isMain: true,
              address: d.address || null,
              phone: d.phone || null,
              gstin: cleanGstin,
            },
          },
          subscription: {
            create: {
              planId: selectedPlan.id,
              status: "active",
              currentPeriodEnd: new Date(Date.now() + planPricing.periodDays * 24 * 60 * 60 * 1000),
            },
          },
          restaurantSettings: {
            create: {
              outletType: d.outletType || "Restaurant & Dine-In",
              fssaiNumber: d.fssaiNumber || null,
              contactPhone: d.phone || (!sessionIdentifier.includes("@") ? sessionIdentifier : null),
              defaultGstRate,
              loyaltyEnabled: true,
              nfcMenuEnabled: true,
            },
          },
        },
      });

      if (cleanUpi) {
        await tx.paymentMethod.create({
          data: {
            businessProfileId: profile.id,
            type: "UPI",
            value: cleanUpi,
            isDefault: true,
          },
        });
      }

      if (appliedCoupon) {
        await tx.promoCoupon.update({
          where: { id: appliedCoupon.id },
          data: { usedCount: { increment: 1 } },
        });
      }

      return { profile, ownerId: ownerId! };
    });

    if (isPaidPlan || appliedCoupon) {
      await recordTelemetry({
        userId: result.ownerId,
        businessProfileId: result.profile.id,
        eventType: "SUBSCRIPTION",
        request: req,
        amount: finalAmount,
        metadata: {
          action: isPaidPlan
            ? "razorpay_registration_payment_verified"
            : "registration_coupon_activated",
          razorpay_order_id: d.razorpay_order_id || null,
          razorpay_payment_id: d.razorpay_payment_id || null,
          planId: selectedPlan.id,
          planName: selectedPlan.name,
          billingCycle: d.billingCycle,
          appliedCoupon: appliedCoupon?.code || null,
          discountAmount,
        },
      });
    }

    if (!existingSessionUser) {
      const token = await createSession({
        id: result.ownerId,
        identifier: sessionIdentifier,
        name: sessionName,
      });
      const cookieStore = await cookies();
      cookieStore.set({
        name: AUTH_COOKIE_NAME,
        value: token,
        ...buildAuthCookieOptions(true),
      });
    }

    return NextResponse.json(
      {
        success: true,
        businessProfileId: result.profile.id,
        redirectTo: "/dashboard",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/restro-pos/register error:", error);
    return NextResponse.json(
      { error: "Failed to register restaurant workspace" },
      { status: 500 }
    );
  }
}
