import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";
import { cachedFetch } from "@/lib/redis";
import {
  FREE_TRIAL_DAYS,
  normalizeBusinessCategory,
  parseJsonKeyList,
  planMatchesCategory,
} from "@/lib/entitlements";
import { recordTelemetry } from "@/lib/telemetry";

export async function GET() {
  try {
    const ctx = await getActiveBusinessContext();

    let businessVertical = "other";
    let currentSubscription: {
      planId: string | null;
      planName: string;
      priceMonthly: number;
      status: string;
      isFreePlan: boolean;
      isTrialExpired: boolean;
      trialDaysRemaining: number | null;
    } | null = null;

    if (ctx?.activeProfileId) {
      const now = new Date();
      const [prof, sub] = await Promise.all([
        prisma.businessProfile.findUnique({
          where: { id: ctx.activeProfileId },
          select: { vertical: true, createdAt: true },
        }),
        prisma.tenantSubscription.findUnique({
          where: { businessProfileId: ctx.activeProfileId },
          include: { plan: true },
        }),
      ]);

      businessVertical = normalizeBusinessCategory(prof?.vertical || "other");
      const isFreePlan = !sub || (sub.plan?.priceMonthly ?? 0) === 0;
      const defaultFreeEnd = prof?.createdAt
        ? new Date(prof.createdAt.getTime() + FREE_TRIAL_DAYS * 24 * 60 * 60 * 1000)
        : null;
      const effectiveEnd = isFreePlan
        ? sub?.currentPeriodEnd || defaultFreeEnd
        : sub?.currentPeriodEnd || null;
      const isTrialExpired = Boolean(isFreePlan && effectiveEnd && now > effectiveEnd);
      const trialDaysRemaining =
        isFreePlan && effectiveEnd
          ? Math.max(0, Math.ceil((effectiveEnd.getTime() - now.getTime()) / (24 * 60 * 60 * 1000)))
          : null;

      currentSubscription = {
        planId: sub?.planId || null,
        planName: sub?.plan?.name || "Free Starter",
        priceMonthly: sub?.plan?.priceMonthly ?? 0,
        status: sub?.status || "active",
        isFreePlan,
        isTrialExpired,
        trialDaysRemaining,
      };
    }

    const plansRawAll = await cachedFetch("plans:active:v1", 300, () =>
      prisma.subscriptionPlan.findMany({
        where: { active: true },
        orderBy: { priceMonthly: "asc" },
      })
    );
    const plansRaw = ctx?.activeProfileId
      ? plansRawAll.filter((p) => planMatchesCategory(p.businessCategory, businessVertical))
      : plansRawAll;

    const plans = plansRaw.map((p) => ({
      id: p.id,
      name: p.name,
      priceMonthly: p.priceMonthly,
      priceYearly: p.priceYearly,
      features: parseJsonKeyList(p.features, []),
      serviceKeys: parseJsonKeyList(p.serviceKeys, []),
      businessCategory: p.businessCategory || "ALL",
      subscriptionType: p.subscriptionType || "CORE",
      durationDays: p.durationDays ?? 30,
      invoiceLimitMonthly: p.invoiceLimitMonthly,
      invoiceLimitYearly: p.invoiceLimitYearly,
      maxUsers: p.maxUsers,
      maxUpiMethods: p.maxUpiMethods,
    }));

    return NextResponse.json({ plans, businessVertical, currentSubscription });
  } catch (error) {
    console.error("GET /api/plans error:", error);
    return NextResponse.json({ error: "Failed to load plans" }, { status: 500 });
  }
}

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

    const [plan, currentSub] = await Promise.all([
      prisma.subscriptionPlan.findUnique({
        where: { id: planId },
        select: { id: true, name: true, priceMonthly: true, priceYearly: true, durationDays: true },
      }),
      prisma.tenantSubscription.findUnique({
        where: { businessProfileId: ctx.activeProfileId },
        include: { plan: true },
      }),
    ]);

    if (!plan) {
      return NextResponse.json({ error: "Plan not found" }, { status: 404 });
    }

    if (billingCycle === "yearly" && plan.durationDays !== 365 && plan.priceYearly <= 0) {
      return NextResponse.json(
        { error: `${plan.name} is a ${plan.durationDays}-day plan and is not available for Yearly billing.` },
        { status: 400 }
      );
    }

    const now = new Date();
    const isSamePlan = currentSub?.planId === plan.id;
    const isCurrentFreeExpired =
      isSamePlan &&
      (currentSub?.plan?.priceMonthly ?? 0) === 0 &&
      currentSub?.currentPeriodEnd &&
      now > currentSub.currentPeriodEnd;

    if (isCurrentFreeExpired && plan.priceMonthly <= 0 && plan.priceYearly <= 0) {
      return NextResponse.json(
        { error: "Your 1-month Free Plan has expired. Please choose a paid plan to upgrade." },
        { status: 400 }
      );
    }

    if (isSamePlan && !isCurrentFreeExpired && currentSub?.status === "active") {
      return NextResponse.json(
        { error: `You are already on the active ${plan.name} plan.` },
        { status: 400 }
      );
    }

    let baseAmount = billingCycle === "yearly" ? plan.priceYearly : plan.priceMonthly;
    let discountAmount = 0;
    let appliedCoupon: string | null = null;

    if (couponCode && baseAmount > 0) {
      const [coupon, profile] = await Promise.all([
        prisma.promoCoupon.findUnique({ where: { code: couponCode } }),
        prisma.businessProfile.findUnique({
          where: { id: ctx.activeProfileId },
          select: { vertical: true },
        }),
      ]);
      if (!coupon || !coupon.active) {
        return NextResponse.json({ error: "Invalid or inactive promo coupon" }, { status: 400 });
      }
      if (coupon.expiresAt && coupon.expiresAt < now) {
        return NextResponse.json({ error: "This promo coupon has expired" }, { status: 400 });
      }
      if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) {
        return NextResponse.json({ error: "This promo coupon usage limit has been reached" }, { status: 400 });
      }
      if (
        coupon.targetCategories &&
        coupon.targetCategories !== "ALL" &&
        !planMatchesCategory(coupon.targetCategories, profile?.vertical || "other")
      ) {
        return NextResponse.json(
          { error: "This promo coupon is not valid for your business category" },
          { status: 400 }
        );
      }
      if (coupon.targetPlanIds && coupon.targetPlanIds !== "ALL") {
        const allowedPlans = coupon.targetPlanIds.split(",").map((s) => s.trim());
        if (!allowedPlans.includes(plan.id)) {
          return NextResponse.json(
            { error: `Promo coupon ${coupon.code} does not work on ${plan.name}` },
            { status: 400 }
          );
        }
      }

      discountAmount =
        coupon.discountType === "PERCENT"
          ? Math.round((baseAmount * coupon.discountValue) / 100)
          : Math.min(baseAmount, coupon.discountValue);
      baseAmount = Math.max(0, baseAmount - discountAmount);
      appliedCoupon = coupon.code;

      await prisma.promoCoupon.update({
        where: { id: coupon.id },
        data: { usedCount: { increment: 1 } },
      });
    }

    await recordTelemetry({
      userId: ctx.user.id,
      businessProfileId: ctx.activeProfileId,
      eventType: "SUBSCRIPTION",
      request,
      amount: baseAmount,
      metadata: {
        action: "upgrade_request",
        planId: plan.id,
        planName: plan.name,
        billingCycle,
        appliedCoupon,
        discountAmount,
      },
    });

    return NextResponse.json({
      success: true,
      finalAmount: baseAmount,
      discountAmount,
      appliedCoupon,
      message: appliedCoupon
        ? `Upgrade request for ${plan.name} (${billingCycle}) submitted with ${appliedCoupon} (₹${discountAmount} off → ₹${baseAmount})! Super Admin will activate it shortly.`
        : `Upgrade request for ${plan.name} (${billingCycle}) received! Our team / Super Admin will activate it shortly.`,
    });
  } catch (error) {
    console.error("POST /api/plans error:", error);
    return NextResponse.json({ error: "Failed to submit upgrade request" }, { status: 500 });
  }
}
