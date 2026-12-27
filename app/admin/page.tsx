import { prisma } from "@/lib/prisma";
import { OverviewClient, type OverviewData } from "./_components/OverviewClient";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sixMonthsStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [
    userCount,
    newUsers30d,
    businessCount,
    verifiedCount,
    subscriptionCount,
    activePlansCount,
    invoiceAgg,
    clientCount,
    activeSubscriptions,
    verticalGroups,
    recentUsers,
    recentTenantsRaw,
    recentInvoicesRaw,
    invoices6m,
    tenants6m,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
    prisma.businessProfile.count(),
    prisma.businessProfile.count({ where: { isVerified: true } }),
    prisma.tenantSubscription.count({ where: { status: { in: ["active", "trialing"] } } }),
    prisma.subscriptionPlan.count({ where: { active: true } }),
    prisma.invoice.aggregate({
      _count: { _all: true },
      _sum: { totalAmount: true },
    }),
    prisma.client.count(),
    prisma.tenantSubscription.findMany({
      where: { status: "active" },
      include: { plan: { select: { priceMonthly: true } } },
    }),
    prisma.businessProfile.groupBy({
      by: ["vertical"],
      _count: { vertical: true },
      orderBy: { _count: { vertical: "desc" } },
      take: 6,
    }),
    prisma.user.findMany({
      where: { createdAt: { gte: sixMonthsStart } },
      select: { createdAt: true },
    }),
    prisma.businessProfile.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true } },
        subscription: { include: { plan: { select: { name: true } } } },
        _count: { select: { invoices: true } },
      },
    }),
    prisma.invoice.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: {
        businessProfile: { select: { businessName: true } },
      },
    }),
    prisma.invoice.findMany({
      where: { createdAt: { gte: sixMonthsStart } },
      select: { createdAt: true, totalAmount: true },
    }),
    prisma.businessProfile.findMany({
      where: { createdAt: { gte: sixMonthsStart } },
      select: { createdAt: true },
    }),
  ]);

  const mrr = activeSubscriptions.reduce((sum, sub) => sum + (sub.plan?.priceMonthly ?? 0), 0);

  // Build 6-month time series buckets
  const monthBuckets = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-IN", { month: "short" });
    return { key, label, users: 0, tenants: 0, gmv: 0, invoices: 0 };
  });
  const bucketMap = new Map(monthBuckets.map((b) => [b.key, b]));

  for (const u of recentUsers) {
    const key = `${u.createdAt.getFullYear()}-${String(u.createdAt.getMonth() + 1).padStart(2, "0")}`;
    const bucket = bucketMap.get(key);
    if (bucket) bucket.users += 1;
  }
  for (const t of tenants6m) {
    const key = `${t.createdAt.getFullYear()}-${String(t.createdAt.getMonth() + 1).padStart(2, "0")}`;
    const bucket = bucketMap.get(key);
    if (bucket) bucket.tenants += 1;
  }
  for (const inv of invoices6m) {
    const key = `${inv.createdAt.getFullYear()}-${String(inv.createdAt.getMonth() + 1).padStart(2, "0")}`;
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.invoices += 1;
      bucket.gmv += inv.totalAmount || 0;
    }
  }

  const data: OverviewData = {
    kpis: {
      userCount,
      newUsers30d,
      businessCount,
      verifiedCount,
      unverifiedCount: Math.max(0, businessCount - verifiedCount),
      subscriptionCount,
      activePlansCount,
      mrr,
      arr: mrr * 12,
      invoiceCount: invoiceAgg._count._all,
      clientCount,
      totalGmv: invoiceAgg._sum.totalAmount ?? 0,
    },
    monthly: monthBuckets.map(({ label, users, tenants, gmv, invoices }) => ({
      label,
      users,
      tenants,
      gmv,
      invoices,
    })),
    verticals: verticalGroups.map((v) => ({
      vertical: v.vertical || "other",
      count: v._count.vertical,
    })),
    recentTenants: recentTenantsRaw.map((t) => ({
      id: t.id,
      businessName: t.businessName,
      ownerName: t.user.name,
      vertical: t.vertical,
      isVerified: t.isVerified,
      planName: t.subscription?.plan?.name || "Free Trial",
      invoiceCount: t._count.invoices,
      createdAt: t.createdAt.toISOString(),
    })),
    recentInvoices: recentInvoicesRaw.map((inv) => ({
      id: inv.id,
      invoiceNo: inv.invoiceNo,
      businessName: inv.businessProfile.businessName,
      totalAmount: inv.totalAmount,
      status: inv.status,
      createdAt: inv.createdAt.toISOString(),
    })),
  };

  return <OverviewClient data={data} />;
}
