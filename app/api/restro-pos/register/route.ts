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

  // Subscription selection
  planId: z.string().trim().optional().default("free"),
  billingCycle: z.enum(["monthly", "yearly"]).optional().default("monthly"),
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
      const createdUser = await prisma.user.create({
        data: {
          name: d.fullName.trim(),
          email: isEmail ? cleanId : null,
          phone: !isEmail ? cleanId : null,
          passwordHash,
        },
      });

      targetUserId = createdUser.id;
      sessionIdentifier = cleanId;
      sessionName = createdUser.name;
    }

    const existingBusiness = await prisma.businessProfile.findFirst({
      where: {
        businessName: { equals: d.restaurantName.trim(), mode: "insensitive" },
        vertical: "restaurant",
      },
      select: { id: true },
    });
    if (existingBusiness) {
      return NextResponse.json(
        {
          error: "A restaurant with this business name is already registered. Redirecting to Login...",
          alreadyRegistered: true,
          redirectTo: "/login",
        },
        { status: 409 }
      );
    }

    // Resolve Free/Starter plan for initial safe provisioning; paid requests are recorded as trialing/pending Super Admin activation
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
    let requestedPaidPlanName: string | null = null;
    if (d.planId && d.planId !== "free" && d.planId !== freePlan.id) {
      const dbPlan = await prisma.subscriptionPlan.findFirst({
        where: { id: d.planId, active: true },
      });
      if (dbPlan && dbPlan.priceMonthly > 0) {
        requestedPaidPlanName = `${dbPlan.name} (${d.billingCycle})`;
        selectedPlan = dbPlan;
      }
    }

    const cleanGstin =
      d.gstStatus !== "unregistered" && d.gstin ? d.gstin.trim().toUpperCase() : null;
    const defaultGstRate = d.gstStatus === "unregistered" ? 0 : d.gstStatus === "composition" ? 1 : 5;

    const result = await prisma.$transaction(async (tx) => {
      const profile = await tx.businessProfile.create({
        data: {
          userId: targetUserId!,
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
              userId: targetUserId!,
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
              // Free plan is active immediately; paid plan selection starts a 14-day trial for Super Admin billing approval
              planId: selectedPlan.id,
              status: requestedPaidPlanName ? "trialing" : "active",
              currentPeriodEnd: requestedPaidPlanName
                ? new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
                : null,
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

      return profile;
    });

    if (!existingSessionUser) {
      const token = await createSession({
        id: targetUserId!,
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
        businessProfileId: result.id,
        redirectTo: "/dashboard",
        requestedPaidPlan: requestedPaidPlanName,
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
