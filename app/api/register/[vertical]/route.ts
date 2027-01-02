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
import { getVerticalRegisterConfig } from "@/lib/vertical-register-config";
import {
  evaluateRegistrationCoupon,
  resolveRegistrationPlanPricing,
  verifyRazorpaySignature,
} from "@/lib/razorpay-register";
import { recordTelemetry } from "@/lib/telemetry";

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120).optional(),
  identifier: z.string().trim().min(5, "Valid email or mobile is required").max(160).optional(),
  password: z.string().min(8, "Password must be at least 8 characters").max(128).optional(),
  businessName: z.string().trim().min(2, "Business name is required").max(160),
  entityType: z.string().trim().min(2).max(60).optional().default("individual"),
  gstin: z.string().trim().max(20).optional().nullable(),
  stateCode: z.string().trim().max(5).optional().default("27"),
  upiId: z.string().trim().max(120).optional().nullable(),
  address: z.string().trim().max(400).optional().nullable(),
  planId: z.string().trim().optional().default("free"),
  billingCycle: z.enum(["monthly", "yearly"]).optional().default("monthly"),
  couponCode: z.string().trim().optional(),
  razorpay_order_id: z.string().trim().optional(),
  razorpay_payment_id: z.string().trim().optional(),
  razorpay_signature: z.string().trim().optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ vertical: string }> }
) {
  try {
    const { vertical } = await context.params;
    const config = getVerticalRegisterConfig(vertical);
    if (!config) {
      return NextResponse.json({ error: "Unsupported business category" }, { status: 404 });
    }

    const ip = getClientIp(req);
    const ipLimit = checkRateLimit(`vertical-reg:ip:${ip}`, 12, 60 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
      );
    }

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please check your details" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const cleanUpi = d.upiId ? d.upiId.trim() : null;
    if (cleanUpi && !/^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/.test(cleanUpi)) {
      return NextResponse.json(
        { error: "Please enter a valid UPI ID (e.g. business@okaxis)." },
        { status: 400 }
      );
    }

    const existingSessionUser = await getCurrentUser();
    let targetUserId = existingSessionUser?.id ?? null;
    let sessionIdentifier = existingSessionUser?.email || existingSessionUser?.phone || "";
    let sessionName = existingSessionUser?.name || "";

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

      const duplicateUser = await prisma.user.findFirst({
        where: {
          OR: [{ email: { equals: cleanId, mode: "insensitive" } }, { phone: cleanId }],
        },
        select: { id: true },
      });
      if (duplicateUser) {
        return NextResponse.json(
          {
            error: "This email or mobile is already registered. Redirecting you to Login...",
            alreadyRegistered: true,
            redirectTo: "/login",
          },
          { status: 409 }
        );
      }

      const passwordHash = await hash(d.password, 12);
      sessionIdentifier = cleanId;
      sessionName = d.fullName.trim();

      // Defer creating User until after payment verification if paid plan
      const checkFree = await prisma.subscriptionPlan.findFirst({
        where: { priceMonthly: 0, active: true },
        orderBy: { createdAt: "asc" },
      });
      const checkSelected =
        d.planId && d.planId !== "free" && d.planId !== checkFree?.id
          ? await prisma.subscriptionPlan.findFirst({ where: { id: d.planId, active: true } })
          : checkFree;
      if (checkSelected) {
        const checkPricing = resolveRegistrationPlanPricing(checkSelected, d.billingCycle);
        const checkCoupon = await evaluateRegistrationCoupon({
          couponCode: d.couponCode,
          vertical: config.verticalId,
          planId: checkSelected.id,
          planName: checkSelected.name,
          baseAmount: checkPricing.amount,
        });
        if (!checkCoupon.ok) {
          return NextResponse.json({ error: checkCoupon.error }, { status: checkCoupon.status });
        }
        if (checkCoupon.finalAmount > 0) {
          if (!d.razorpay_order_id || !d.razorpay_payment_id || !d.razorpay_signature) {
            return NextResponse.json(
              {
                requiresPayment: true,
                error: `Payment of ₹${checkCoupon.finalAmount} is required to register with ${checkSelected.name}.`,
              },
              { status: 402 }
            );
          }
          if (
            !verifyRazorpaySignature({
              orderId: d.razorpay_order_id,
              paymentId: d.razorpay_payment_id,
              signature: d.razorpay_signature,
            })
          ) {
            return NextResponse.json(
              { error: "Payment signature verification failed. Please complete payment." },
              { status: 400 }
            );
          }
        }
      }

      const createdUser = await prisma.user.create({
        data: {
          name: d.fullName.trim(),
          email: isEmail ? cleanId : null,
          phone: !isEmail ? cleanId : null,
          passwordHash,
        },
      });

      targetUserId = createdUser.id;
    } else {
      const existingBiz = await prisma.businessProfile.findFirst({
        where: {
          userId: targetUserId,
          businessName: { equals: d.businessName.trim(), mode: "insensitive" },
          vertical: config.verticalId,
        },
        select: { id: true },
      });
      if (existingBiz) {
        return NextResponse.json(
          {
            error: "You already have a business registered with this name.",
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
          features: JSON.stringify(["GST Invoicing", "Inventory & Parties", "UPI QR"]),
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
      vertical: config.verticalId,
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
      if (
        !verifyRazorpaySignature({
          orderId: d.razorpay_order_id,
          paymentId: d.razorpay_payment_id,
          signature: d.razorpay_signature,
        })
      ) {
        return NextResponse.json(
          { error: "Payment signature verification failed. Please complete payment." },
          { status: 400 }
        );
      }
    }

    const cleanGstin = d.gstin ? d.gstin.trim().toUpperCase() : null;

    const result = await prisma.$transaction(async (tx) => {
      const profile = await tx.businessProfile.create({
        data: {
          userId: targetUserId!,
          businessName: d.businessName.trim(),
          businessType: d.entityType,
          vertical: config.verticalId,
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
              userId: targetUserId!,
              role: "OWNER",
              status: "ACTIVE",
            },
          },
          branches: {
            create: {
              name: "Main Branch",
              address: d.address || null,
              gstin: cleanGstin,
              isMain: true,
            },
          },
        },
      });

      const periodEnd = new Date(Date.now() + planPricing.periodDays * 24 * 60 * 60 * 1000);

      await tx.tenantSubscription.create({
        data: {
          businessProfileId: profile.id,
          planId: selectedPlan.id,
          status: "active",
          currentPeriodEnd: periodEnd,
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

      return profile;
    });

    if (isPaidPlan || appliedCoupon) {
      await recordTelemetry({
        userId: targetUserId,
        businessProfileId: result.id,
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

    const token = await createSession({
      id: targetUserId,
      identifier: sessionIdentifier,
      name: sessionName,
    });
    const cookieStore = await cookies();
    cookieStore.set({
      name: AUTH_COOKIE_NAME,
      value: token,
      ...buildAuthCookieOptions(true),
    });

    return NextResponse.json(
      {
        success: true,
        profileId: result.id,
        redirectTo: "/dashboard",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/register/[vertical] error:", error);
    return NextResponse.json({ error: "Registration failed. Please try again." }, { status: 500 });
  }
}
