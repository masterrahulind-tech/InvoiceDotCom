import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/admin-auth";

export async function GET() {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const now = new Date();
  const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [recentTenants, recentInvoices, recentSubs, expiringSubs] = await Promise.all([
    prisma.businessProfile.findMany({
      select: { id: true, businessName: true, vertical: true, isVerified: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.invoice.findMany({
      select: {
        id: true,
        invoiceNo: true,
        totalAmount: true,
        status: true,
        createdAt: true,
        businessProfile: { select: { businessName: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.tenantSubscription.findMany({
      select: {
        id: true,
        status: true,
        createdAt: true,
        businessProfile: { select: { businessName: true } },
        plan: { select: { name: true, priceMonthly: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.tenantSubscription.findMany({
      where: {
        currentPeriodEnd: { lte: in7Days },
        status: { in: ["active", "past_due", "trialing"] },
      },
      include: {
        businessProfile: { select: { id: true, businessName: true } },
        plan: { select: { name: true } },
      },
      orderBy: { currentPeriodEnd: "asc" },
    }),
  ]);

  const auditEvents = [
    ...recentTenants.map((t) => ({
      id: `tenant-${t.id}`,
      kind: "TENANT_SIGNUP",
      title: `New business registered: ${t.businessName}`,
      meta: `${t.vertical} · ${t.isVerified ? "Verified" : "Pending Verification"}`,
      createdAt: t.createdAt.toISOString(),
    })),
    ...recentSubs.map((s) => ({
      id: `sub-${s.id}`,
      kind: "SUBSCRIPTION",
      title: `${s.businessProfile.businessName} on ${s.plan.name}`,
      meta: `Status: ${s.status.toUpperCase()} · ₹${s.plan.priceMonthly}/mo`,
      createdAt: s.createdAt.toISOString(),
    })),
    ...recentInvoices.map((inv) => ({
      id: `inv-${inv.id}`,
      kind: "INVOICE",
      title: `Invoice ${inv.invoiceNo} — ₹${Number(inv.totalAmount || 0).toLocaleString("en-IN")}`,
      meta: `${inv.businessProfile.businessName} · ${inv.status}`,
      createdAt: inv.createdAt.toISOString(),
    })),
  ]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 25);

  return NextResponse.json({
    auditEvents,
    expiringSubs: expiringSubs.map((s) => ({
      id: s.id,
      businessProfileId: s.businessProfileId,
      businessName: s.businessProfile.businessName,
      planName: s.plan.name,
      status: s.status,
      currentPeriodEnd: s.currentPeriodEnd ? s.currentPeriodEnd.toISOString() : null,
    })),
  });
}

export async function POST() {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const now = new Date();
  const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const expiringSubs = await prisma.tenantSubscription.findMany({
    where: {
      currentPeriodEnd: { lte: in7Days },
      status: { in: ["active", "past_due", "trialing"] },
    },
    include: {
      businessProfile: { select: { id: true, businessName: true } },
      plan: { select: { name: true } },
    },
  });

  let sentCount = 0;
  for (const sub of expiringSubs) {
    const recentAlert = await prisma.systemNotification.findFirst({
      where: {
        targetProfileId: sub.businessProfileId,
        type: "WARNING",
        title: { contains: "Renewal" },
        createdAt: { gte: last24h },
      },
      select: { id: true },
    });
    if (recentAlert) continue;

    const expired = sub.currentPeriodEnd && sub.currentPeriodEnd < now;
    await prisma.systemNotification.create({
      data: {
        title: expired ? "Subscription Renewal Overdue" : "Subscription Renewal Reminder",
        message: expired
          ? `Your ${sub.plan.name} plan expired on ${sub.currentPeriodEnd?.toLocaleDateString("en-IN")}. Renew now to avoid service interruption.`
          : `Your ${sub.plan.name} plan renews/expires on ${sub.currentPeriodEnd?.toLocaleDateString("en-IN")}. Keep your billing active.`,
        type: "WARNING",
        targetVertical: "ALL",
        targetProfileId: sub.businessProfileId,
        ctaLabel: "Renew Plan",
        ctaUrl: "/dashboard",
        createdById: admin.id,
      },
    });
    sentCount += 1;
  }

  return NextResponse.json({
    scanned: expiringSubs.length,
    sentCount,
  });
}
