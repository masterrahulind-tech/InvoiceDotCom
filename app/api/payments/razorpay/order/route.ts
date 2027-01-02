import { NextRequest, NextResponse } from "next/server";
import { getActiveBusinessContext } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordTelemetry } from "@/lib/telemetry";
import {
  activateTenantSubscription,
  evaluateSubscriptionCheckout,
} from "@/lib/razorpay-subscriptions";

export async function POST(request: NextRequest) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const planId = typeof body?.planId === "string" ? body.planId : "";
    const billingCycle = body?.billingCycle === "yearly" ? "yearly" : "monthly";
    const couponCode =
      typeof body?.couponCode === "string" ? body.couponCode.trim().toUpperCase() : "";

    const evalResult = await evaluateSubscriptionCheckout({
      businessProfileId: ctx.activeProfileId,
      planId,
      billingCycle,
      couponCode,
    });

    if (!evalResult.ok) {
      return NextResponse.json({ error: evalResult.error }, { status: evalResult.status });
    }

    const { plan, discountAmount, finalAmount, appliedCoupon } = evalResult.data;

    // Free plan or 100% coupon discount: activate immediately without Razorpay order
    if (finalAmount <= 0) {
      const subscription = await activateTenantSubscription({
        businessProfileId: ctx.activeProfileId,
        planId: plan.id,
        durationDays: plan.durationDays,
        billingCycle,
        couponId: appliedCoupon?.id,
      });

      await recordTelemetry({
        userId: ctx.user.id,
        businessProfileId: ctx.activeProfileId,
        eventType: "SUBSCRIPTION",
        request,
        amount: 0,
        metadata: {
          action: "free_or_100pct_coupon_activated",
          planId: plan.id,
          planName: plan.name,
          billingCycle,
          appliedCoupon: appliedCoupon?.code || null,
          discountAmount,
        },
      });

      return NextResponse.json({
        freeActivation: true,
        subscription,
        message: appliedCoupon
          ? `${plan.name} activated with ${appliedCoupon.code} (100% off)!`
          : `${plan.name} is now active!`,
      });
    }

    const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return NextResponse.json(
        {
          error:
            "Razorpay is not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to your environment variables.",
        },
        { status: 503 }
      );
    }

    const amountPaise = Math.round(finalAmount * 100);
    const receipt = `sub_${ctx.activeProfileId.slice(-8)}_${Date.now()}`.slice(0, 40);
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
          businessProfileId: ctx.activeProfileId,
          planId: plan.id,
          planName: plan.name,
          billingCycle,
          couponCode: appliedCoupon?.code || "",
        },
      }),
    });

    const rzpData = await rzpRes.json().catch(() => ({}));
    if (!rzpRes.ok || !rzpData?.id) {
      console.error("Razorpay order creation failed:", rzpData);
      return NextResponse.json(
        {
          error:
            rzpData?.error?.description ||
            "Could not create Razorpay payment order. Please check Razorpay credentials.",
        },
        { status: 502 }
      );
    }

    const profile = await prisma.businessProfile.findUnique({
      where: { id: ctx.activeProfileId },
      select: { businessName: true },
    });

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
        name: profile?.businessName || ctx.user.name || "",
        email: ctx.user.email || "",
        contact: ctx.user.phone || "",
      },
    });
  } catch (error) {
    console.error("POST /api/payments/razorpay/order error:", error);
    return NextResponse.json({ error: "Failed to initiate Razorpay payment" }, { status: 500 });
  }
}
