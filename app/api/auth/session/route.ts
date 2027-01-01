import { NextResponse } from "next/server";
import { getActiveBusinessContext, getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveTenantQuotas, resolveTenantServices } from "@/lib/entitlements";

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

  if (ctx?.activeProfileId) {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const yearStart = new Date(now.getFullYear(), 0, 1);

    const [sub, monthCount, yearCount] = await Promise.all([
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

    if (sub) {
      planId = sub.planId;
      planName = sub.plan?.name || "Custom Plan";
      entitlements = resolveTenantServices({
        planServiceKeys: sub.plan?.serviceKeys,
        customServices: sub.customServices,
        restrictedServices: sub.restrictedServices,
        subscriptionStatus: sub.status,
      });
      quotas = resolveTenantQuotas({
        planInvoiceLimitMonthly: sub.plan?.invoiceLimitMonthly,
        planInvoiceLimitYearly: sub.plan?.invoiceLimitYearly,
        planMaxUsers: sub.plan?.maxUsers,
        customInvoiceLimitMonthly: sub.customInvoiceLimitMonthly,
        customInvoiceLimitYearly: sub.customInvoiceLimitYearly,
        customMaxUsers: sub.customMaxUsers,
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
      invoicesUsedThisMonth,
      invoicesUsedThisYear,
    },
  });
}
