import { NextResponse } from "next/server";
import { getActiveBusinessContext, getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FREE_TRIAL_DAYS, resolveTenantQuotas, resolveTenantServices } from "@/lib/entitlements";

export async function GET() {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  const [dbUser, ctx] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.userId },
      select: { systemRole: true },
    }),
    getActiveBusinessContext(),
  ]);

  let entitlements = resolveTenantServices({});
  let quotas = resolveTenantQuotas({});
  let planName = "Free Starter";
  let planId: string | null = null;
  let invoicesUsedThisMonth = 0;
  let invoicesUsedThisYear = 0;
  let isFreePlan = true;
  let trialEndsAt: string | null = null;
  let trialDaysRemaining: number | null = null;

  if (ctx?.activeProfileId) {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const yearStart = new Date(now.getFullYear(), 0, 1);

    const [profile, sub, monthCount, yearCount] = await Promise.all([
      prisma.businessProfile.findUnique({
        where: { id: ctx.activeProfileId },
        select: { createdAt: true },
      }),
      prisma.tenantSubscription.findUnique({
        where: { businessProfileId: ctx.activeProfileId },
        include: { plan: true },
      }),
      prisma.invoice.count({
        where: { businessProfileId: ctx.activeProfileId, createdAt: { gte: monthStart } },
      }),
      prisma.invoice.count({
        where: { businessProfileId: ctx.activeProfileId, createdAt: { gte: yearStart } },
      }),
    ]);

    invoicesUsedThisMonth = monthCount;
    invoicesUsedThisYear = yearCount;

    isFreePlan = !sub || (sub.plan?.priceMonthly ?? 0) === 0;
    const defaultFreeEnd = profile?.createdAt
      ? new Date(profile.createdAt.getTime() + FREE_TRIAL_DAYS * 24 * 60 * 60 * 1000)
      : null;
    const effectiveEnd = isFreePlan
      ? sub?.currentPeriodEnd || defaultFreeEnd
      : sub?.currentPeriodEnd || null;

    trialEndsAt = effectiveEnd ? effectiveEnd.toISOString() : null;
    trialDaysRemaining =
      isFreePlan && effectiveEnd
        ? Math.max(0, Math.ceil((effectiveEnd.getTime() - now.getTime()) / (24 * 60 * 60 * 1000)))
        : null;

    if (sub) {
      planId = sub.planId;
      planName = sub.plan?.name || "Custom Plan";
      entitlements = resolveTenantServices({
        planServiceKeys: sub.plan?.serviceKeys,
        customServices: sub.customServices,
        restrictedServices: sub.restrictedServices,
        subscriptionStatus: sub.status,
        isFreePlan,
        trialEndsAt: effectiveEnd,
        now,
      });
      quotas = resolveTenantQuotas({
        planInvoiceLimitMonthly: sub.plan?.invoiceLimitMonthly,
        planInvoiceLimitYearly: sub.plan?.invoiceLimitYearly,
        planMaxUsers: sub.plan?.maxUsers,
        planMaxUpiMethods: sub.plan?.maxUpiMethods,
        customInvoiceLimitMonthly: sub.customInvoiceLimitMonthly,
        customInvoiceLimitYearly: sub.customInvoiceLimitYearly,
        customMaxUsers: sub.customMaxUsers,
        customMaxUpiMethods: sub.customMaxUpiMethods,
      });
    } else {
      entitlements = resolveTenantServices({
        isFreePlan: true,
        trialEndsAt: effectiveEnd,
        now,
      });
    }
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      ...session,
      systemRole: dbUser?.systemRole ?? "USER",
    },
    entitlements: {
      ...entitlements,
      ...quotas,
      planId,
      planName,
      isFreePlan,
      trialEndsAt,
      trialDaysRemaining,
      invoicesUsedThisMonth,
      invoicesUsedThisYear,
    },
  });
}
