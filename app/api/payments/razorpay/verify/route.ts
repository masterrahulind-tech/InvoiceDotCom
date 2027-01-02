import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getActiveBusinessContext } from "@/lib/auth";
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

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return NextResponse.json(
        { error: "Razorpay secret is not configured on the server." },
        { status: 503 }
      );
    }

    const body = await request.json();
    const razorpay_order_id =
      typeof body?.razorpay_order_id === "string" ? body.razorpay_order_id : "";
    const razorpay_payment_id =
      typeof body?.razorpay_payment_id === "string" ? body.razorpay_payment_id : "";
    const razorpay_signature =
      typeof body?.razorpay_signature === "string" ? body.razorpay_signature : "";
    const planId = typeof body?.planId === "string" ? body.planId : "";
    const billingCycle = body?.billingCycle === "yearly" ? "yearly" : "monthly";
    const couponCode =
      typeof body?.couponCode === "string" ? body.couponCode.trim().toUpperCase() : "";

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !planId) {
      return NextResponse.json({ error: "Missing Razorpay payment details." }, { status: 400 });
    }

    const expectedHex = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const expectedBuf = Buffer.from(expectedHex, "utf8");
    const receivedBuf = Buffer.from(razorpay_signature, "utf8");
    if (
      expectedBuf.length !== receivedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, receivedBuf)
    ) {
      return NextResponse.json(
        { error: "Payment signature verification failed. Please contact support if charged." },
        { status: 400 }
      );
    }

    const evalResult = await evaluateSubscriptionCheckout({
      businessProfileId: ctx.activeProfileId,
      planId,
      billingCycle,
      couponCode,
    });

    if (!evalResult.ok) {
      return NextResponse.json({ error: evalResult.error }, { status: evalResult.status });
    }

    const { plan, finalAmount, discountAmount, appliedCoupon } = evalResult.data;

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
      amount: finalAmount,
      metadata: {
        action: "razorpay_payment_verified",
        razorpay_order_id,
        razorpay_payment_id,
        planId: plan.id,
        planName: plan.name,
        billingCycle,
        appliedCoupon: appliedCoupon?.code || null,
        discountAmount,
      },
    });

    return NextResponse.json({
      success: true,
      subscription,
      message: `Payment verified! ${plan.name} (${billingCycle}) is now active.`,
    });
  } catch (error) {
    console.error("POST /api/payments/razorpay/verify error:", error);
    return NextResponse.json({ error: "Failed to verify Razorpay payment" }, { status: 500 });
  }
}
