import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { planMatchesCategory } from "@/lib/entitlements";

export function verifyRazorpaySignature(opts: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret || !opts.orderId || !opts.paymentId || !opts.signature) {
    return false;
  }
  const expectedHex = crypto
    .createHmac("sha256", keySecret)
    .update(`${opts.orderId}|${opts.paymentId}`)
    .digest("hex");
  const expectedBuf = Buffer.from(expectedHex, "utf8");
  const receivedBuf = Buffer.from(opts.signature, "utf8");
  return (
    expectedBuf.length === receivedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, receivedBuf)
  );
}

export function resolveRegistrationPlanPricing(
  plan: { priceMonthly: number; priceYearly: number; durationDays?: number | null },
  billingCycle: "monthly" | "yearly"
): { isYearlyPlan: boolean; amount: number; periodDays: number } {
  const durationDays = plan.durationDays ?? 30;
  const isYearlyPlan =
    durationDays === 365 || (billingCycle === "yearly" && plan.priceYearly > 0);
  const amount = isYearlyPlan
    ? plan.priceYearly || plan.priceMonthly
    : plan.priceMonthly;
  const periodDays = isYearlyPlan ? 365 : durationDays > 0 ? durationDays : 30;
  return { isYearlyPlan, amount, periodDays };
}

export async function evaluateRegistrationCoupon(opts: {
  couponCode?: string;
  vertical: string;
  planId: string;
  planName: string;
  baseAmount: number;
}): Promise<
  | {
      ok: true;
      coupon: { id: string; code: string } | null;
      discountAmount: number;
      finalAmount: number;
    }
  | { ok: false; status: number; error: string }
> {
  const code = (opts.couponCode || "").trim().toUpperCase();
  if (!code || opts.baseAmount <= 0) {
    return { ok: true, coupon: null, discountAmount: 0, finalAmount: opts.baseAmount };
  }

  const now = new Date();
  const coupon = await prisma.promoCoupon.findUnique({ where: { code } });
  if (!coupon || !coupon.active) {
    return { ok: false, status: 400, error: "Invalid or inactive promo coupon." };
  }
  if (coupon.expiresAt && coupon.expiresAt < now) {
    return { ok: false, status: 400, error: "This promo coupon has expired." };
  }
  if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) {
    return { ok: false, status: 400, error: "This promo coupon usage limit has been reached." };
  }
  if (
    coupon.targetCategories &&
    coupon.targetCategories !== "ALL" &&
    !planMatchesCategory(coupon.targetCategories, opts.vertical || "other")
  ) {
    return {
      ok: false,
      status: 400,
      error: "This promo coupon is not valid for this business category.",
    };
  }
  if (coupon.targetPlanIds && coupon.targetPlanIds !== "ALL") {
    const allowedPlans = coupon.targetPlanIds.split(",").map((s) => s.trim());
    if (!allowedPlans.includes(opts.planId)) {
      return {
        ok: false,
        status: 400,
        error: `Promo coupon ${coupon.code} does not work on ${opts.planName}.`,
      };
    }
  }

  const discountAmount =
    coupon.discountType === "PERCENT"
      ? Math.round((opts.baseAmount * coupon.discountValue) / 100)
      : Math.min(opts.baseAmount, coupon.discountValue);
  const finalAmount = Math.max(0, opts.baseAmount - discountAmount);

  return {
    ok: true,
    coupon: { id: coupon.id, code: coupon.code },
    discountAmount,
    finalAmount,
  };
}
