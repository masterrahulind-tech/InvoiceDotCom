import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  evaluateRegistrationCoupon,
  resolveRegistrationPlanPricing,
} from "@/lib/razorpay-register";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const ipLimit = checkRateLimit(`reg-order:ip:${ip}`, 20, 60 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Too many payment attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
      );
    }

    const body = await req.json();
    const planId = typeof body?.planId === "string" ? body.planId.trim() : "";
    const billingCycle = body?.billingCycle === "yearly" ? "yearly" : "monthly";
    const identifier = typeof body?.identifier === "string" ? body.identifier.trim() : "";
    const businessName = typeof body?.businessName === "string" ? body.businessName.trim() : "";
    const vertical = typeof body?.vertical === "string" ? body.vertical.trim() : "other";
    const fullName = typeof body?.fullName === "string" ? body.fullName.trim() : "";
    const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
    const couponCode = typeof body?.couponCode === "string" ? body.couponCode.trim().toUpperCase() : "";

    if (!planId || !businessName) {
      return NextResponse.json(
        { error: "Plan and business name are required." },
        { status: 400 }
      );
    }

    const existingSessionUser = await getCurrentUser();
    if (!existingSessionUser && identifier) {
      const isEmail = identifier.includes("@");
      const cleanId = isEmail ? identifier.toLowerCase() : identifier;
      const duplicateUser = await prisma.user.findFirst({
        where: {
          OR: [{ email: { equals: cleanId, mode: "insensitive" } }, { phone: cleanId }],
        },
        select: { id: true },
      });
      if (duplicateUser) {
        return NextResponse.json(
          {
            error: "This email or mobile is already registered. Redirecting to Login...",
            alreadyRegistered: true,
            redirectTo: "/login",
          },
          { status: 409 }
        );
      }
    }

    if (existingSessionUser) {
      const existingOwnBiz = await prisma.businessProfile.findFirst({
        where: {
          userId: existingSessionUser.id,
          businessName: { equals: businessName, mode: "insensitive" },
          vertical,
        },
        select: { id: true },
      });
      if (existingOwnBiz) {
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

    const plan = await prisma.subscriptionPlan.findFirst({
      where: { id: planId, active: true },
      select: {
        id: true,
        name: true,
        priceMonthly: true,
        priceYearly: true,
        durationDays: true,
      },
    });

    if (!plan) {
      return NextResponse.json({ error: "Selected plan not found or inactive." }, { status: 404 });
    }

    const { amount: baseAmount } = resolveRegistrationPlanPricing(plan, billingCycle);
    if (baseAmount <= 0) {
      return NextResponse.json({ freeActivation: true });
    }

    const couponEval = await evaluateRegistrationCoupon({
      couponCode,
      vertical,
      planId: plan.id,
      planName: plan.name,
      baseAmount,
    });
    if (!couponEval.ok) {
      return NextResponse.json({ error: couponEval.error }, { status: couponEval.status });
    }

    const { finalAmount, discountAmount, coupon: appliedCoupon } = couponEval;
    if (finalAmount <= 0) {
      return NextResponse.json({
        freeActivation: true,
        appliedCoupon: appliedCoupon?.code || null,
        discountAmount,
      });
    }

    const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return NextResponse.json(
        { error: "Razorpay payment gateway is not configured on the server." },
        { status: 503 }
      );
    }

    const amountPaise = Math.round(finalAmount * 100);
    const receipt = `reg_${vertical.slice(0, 6)}_${Date.now()}`.slice(0, 40);
    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

    const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: "INR",
        receipt,
        notes: {
          source: "invoicedotcom",
          flow: "registration",
          vertical,
          planId: plan.id,
          planName: plan.name,
          billingCycle,
          businessName,
          couponCode: appliedCoupon?.code || "",
          discountAmount: String(discountAmount),
        },
      }),
    });

    const rzpData = await rzpRes.json().catch(() => ({}));
    if (!rzpRes.ok || !rzpData?.id) {
      console.error("Razorpay registration order error:", rzpData);
      return NextResponse.json(
        { error: rzpData?.error?.description || "Could not create Razorpay payment order." },
        { status: 502 }
      );
    }

    const isEmail = identifier.includes("@");
    return NextResponse.json({
      freeActivation: false,
      keyId,
      orderId: rzpData.id,
      amount: rzpData.amount,
      currency: rzpData.currency || "INR",
      planName: plan.name,
      finalAmount,
      discountAmount,
      appliedCoupon: appliedCoupon?.code || null,
      prefill: {
        name: fullName || businessName || existingSessionUser?.name || "",
        email: isEmail ? identifier : existingSessionUser?.email || "",
        contact: phone || (!isEmail ? identifier : existingSessionUser?.phone || ""),
      },
    });
  } catch (error) {
    console.error("POST /api/payments/razorpay/register-order error:", error);
    return NextResponse.json({ error: "Failed to initiate payment" }, { status: 500 });
  }
}
