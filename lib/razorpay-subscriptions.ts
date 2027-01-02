import { prisma } from "@/lib/prisma";
import { planMatchesCategory } from "@/lib/entitlements";

export interface SubscriptionCheckoutEval {
  plan: {
    id: string;
    name: string;
    priceMonthly: number;
    priceYearly: number;
    durationDays: number;
  };
  baseAmount: number;
  discountAmount: number;
  finalAmount: number;
  appliedCoupon: { id: string; code: string } | null;
}

export async function evaluateSubscriptionCheckout(opts: {
  businessProfileId: string;
  planId: string;
  billingCycle: "monthly" | "yearly";
  couponCode?: string;
}): Promise<{ ok: true; data: SubscriptionCheckoutEval } | { ok: false; status: number; error: string }> {
  const { businessProfileId, planId, billingCycle } = opts;
  const couponCode = (opts.couponCode || "").trim().toUpperCase();

  const [plan, currentSub, profile] = await Promise.all([
    prisma.subscriptionPlan.findUnique({
      where: { id: planId },
      select: {
        id: true,
        name: true,
        priceMonthly: true,
        priceYearly: true,
        durationDays: true,
        active: true,
      },
    }),
    prisma.tenantSubscription.findUnique({
      where: { businessProfileId },
      include: { plan: true },
    }),
    prisma.businessProfile.findUnique({
      where: { id: businessProfileId },
      select: { vertical: true },
    }),
  ]);

  if (!plan || !plan.active) {
    return { ok: false, status: 404, error: "Subscription plan not found or inactive." };
  }

  if (billingCycle === "yearly" && plan.durationDays !== 365 && plan.priceYearly <= 0) {
    return {
      ok: false,
      status: 400,
      error: `${plan.name} is a ${plan.durationDays}-day plan and is not available for Yearly billing.`,
    };
  }

  const now = new Date();
  const isSamePlan = currentSub?.planId === plan.id;
  const isCurrentFreeExpired =
    isSamePlan &&
    (currentSub?.plan?.priceMonthly ?? 0) === 0 &&
    currentSub?.currentPeriodEnd &&
    now > currentSub.currentPeriodEnd;

  if (isCurrentFreeExpired && plan.priceMonthly <= 0 && plan.priceYearly <= 0) {
    return {
      ok: false,
      status: 400,
      error: "Your 1-month Free Plan has expired. Please choose a paid plan to upgrade.",
    };
  }

  if (isSamePlan && !isCurrentFreeExpired && currentSub?.status === "active") {
    return {
      ok: false,
      status: 400,
      error: `You are already on the active ${plan.name} plan.`,
    };
  }

  const baseAmount =
    billingCycle === "yearly" ? plan.priceYearly || plan.priceMonthly : plan.priceMonthly;
  let discountAmount = 0;
  let appliedCoupon: { id: string; code: string } | null = null;

  if (couponCode && baseAmount > 0) {
    const coupon = await prisma.promoCoupon.findUnique({ where: { code: couponCode } });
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
      !planMatchesCategory(coupon.targetCategories, profile?.vertical || "other")
    ) {
      return {
        ok: false,
        status: 400,
        error: "This promo coupon is not valid for your business category.",
      };
    }
    if (coupon.targetPlanIds && coupon.targetPlanIds !== "ALL") {
      const allowedPlans = coupon.targetPlanIds.split(",").map((s) => s.trim());
      if (!allowedPlans.includes(plan.id)) {
        return {
          ok: false,
          status: 400,
          error: `Promo coupon ${coupon.code} does not work on ${plan.name}.`,
        };
      }
    }

    discountAmount =
      coupon.discountType === "PERCENT"
        ? Math.round((baseAmount * coupon.discountValue) / 100)
        : Math.min(baseAmount, coupon.discountValue);
    appliedCoupon = { id: coupon.id, code: coupon.code };
  }

  const finalAmount = Math.max(0, baseAmount - discountAmount);
  return {
    ok: true,
    data: { plan, baseAmount, discountAmount, finalAmount, appliedCoupon },
  };
}

export async function activateTenantSubscription(opts: {
  businessProfileId: string;
  planId: string;
  durationDays: number;
  billingCycle: "monthly" | "yearly";
  couponId?: string | null;
}) {
  const now = new Date();
  const periodDays =
    opts.billingCycle === "yearly" ? 365 : opts.durationDays > 0 ? opts.durationDays : 30;
  const periodEnd = new Date(now.getTime() + periodDays * 24 * 60 * 60 * 1000);

  return prisma.$transaction(async (tx) => {
    const subscription = await tx.tenantSubscription.upsert({
      where: { businessProfileId: opts.businessProfileId },
      update: {
        planId: opts.planId,
        status: "active",
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
      },
      create: {
        businessProfileId: opts.businessProfileId,
        planId: opts.planId,
        status: "active",
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
      },
    });

    if (opts.couponId) {
      await tx.promoCoupon.update({
        where: { id: opts.couponId },
        data: { usedCount: { increment: 1 } },
      });
    }

    return subscription;
  });
}
