import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/admin-auth";

export async function GET(req: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const range = searchParams.get("range") || "30d";
    const now = new Date();
    let since: Date | undefined;
    if (range === "today") {
      since = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (range === "7d") {
      since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (range === "30d") {
      since = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    const [outlets, orders, feedbackAgg, activeTablesCount, activeKotsCount, loyaltyAgg] =
      await Promise.all([
        prisma.businessProfile.findMany({
          where: { vertical: "restaurant" },
          include: {
            user: { select: { name: true, email: true, phone: true } },
            subscription: {
              include: { plan: { select: { id: true, name: true, priceMonthly: true } } },
            },
            _count: {
              select: {
                restaurantTables: true,
                menuItems: true,
                nfcCards: true,
                branches: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        }),
        prisma.restaurantOrder.findMany({
          where: {
            status: { not: "CANCELLED" },
            ...(since ? { createdAt: { gte: since } } : {}),
          },
          include: {
            businessProfile: { select: { id: true, businessName: true } },
            table: { select: { label: true } },
          },
          orderBy: { createdAt: "desc" },
        }),
        prisma.customerFeedback.aggregate({
          _count: { _all: true },
          _avg: { rating: true },
        }),
        prisma.restaurantTable.count({
          where: { status: { in: ["OCCUPIED", "BILL_PRINTED"] } },
        }),
        prisma.kitchenTicket.count({
          where: { status: { in: ["NEW", "PREPARING", "READY"] } },
        }),
        prisma.loyaltyAccount.aggregate({
          _count: { _all: true },
          _sum: { pointsBalance: true },
        }),
      ]);

    const settledOrders = orders.filter((o) => o.status === "SETTLED");
    const totalPosRevenue = settledOrders.reduce((s, o) => s + (o.grandTotal || 0), 0);
    const totalTaxCollected = settledOrders.reduce((s, o) => s + (o.taxAmount || 0), 0);
    const avgOrderValue =
      settledOrders.length > 0 ? totalPosRevenue / settledOrders.length : 0;

    // Channel & payment splits
    const byChannel: Record<string, { count: number; revenue: number }> = {
      DINE_IN: { count: 0, revenue: 0 },
      TAKEAWAY: { count: 0, revenue: 0 },
      DELIVERY: { count: 0, revenue: 0 },
    };
    const byPayment: Record<string, { count: number; revenue: number }> = {};

    const perOutletMap = new Map<
      string,
      { ordersCount: number; settledCount: number; revenue: number; lastOrderAt: string | null }
    >();

    for (const o of orders) {
      const ch = byChannel[o.orderType] || { count: 0, revenue: 0 };
      ch.count += 1;
      if (o.status === "SETTLED") ch.revenue += o.grandTotal || 0;
      byChannel[o.orderType] = ch;

      if (o.status === "SETTLED") {
        const pm = (o.paymentMode || "cash").toLowerCase();
        const pmEntry = byPayment[pm] || { count: 0, revenue: 0 };
        pmEntry.count += 1;
        pmEntry.revenue += o.grandTotal || 0;
        byPayment[pm] = pmEntry;
      }

      const prev = perOutletMap.get(o.businessProfileId) || {
        ordersCount: 0,
        settledCount: 0,
        revenue: 0,
        lastOrderAt: null,
      };
      prev.ordersCount += 1;
      if (o.status === "SETTLED") {
        prev.settledCount += 1;
        prev.revenue += o.grandTotal || 0;
      }
      if (!prev.lastOrderAt || o.createdAt.toISOString() > prev.lastOrderAt) {
        prev.lastOrderAt = o.createdAt.toISOString();
      }
      perOutletMap.set(o.businessProfileId, prev);
    }

    const posMrr = outlets.reduce((sum, o) => {
      if (o.subscription?.status === "active") {
        return sum + (o.subscription.plan?.priceMonthly ?? 0);
      }
      return sum;
    }, 0);

    const outletRows = outlets.map((o) => {
      const stats = perOutletMap.get(o.id) || {
        ordersCount: 0,
        settledCount: 0,
        revenue: 0,
        lastOrderAt: null,
      };
      return {
        id: o.id,
        businessName: o.businessName,
        ownerName: o.user.name,
        ownerEmail: o.user.email,
        ownerPhone: o.user.phone,
        isVerified: o.isVerified,
        planName: o.subscription?.plan?.name || "Free",
        subscriptionStatus: o.subscription?.status || "free",
        planPriceMonthly: o.subscription?.plan?.priceMonthly ?? 0,
        tablesCount: o._count.restaurantTables,
        menuItemsCount: o._count.menuItems,
        nfcCardsCount: o._count.nfcCards,
        branchesCount: o._count.branches,
        ordersCount: stats.ordersCount,
        settledCount: stats.settledCount,
        revenue: Math.round(stats.revenue * 100) / 100,
        lastOrderAt: stats.lastOrderAt,
      };
    });

    return NextResponse.json({
      range,
      summary: {
        outletsCount: outlets.length,
        paidOutletsCount: outlets.filter((o) => o.subscription?.status === "active").length,
        posMrr,
        totalOrders: orders.length,
        settledOrders: settledOrders.length,
        totalPosRevenue: Math.round(totalPosRevenue * 100) / 100,
        totalTaxCollected: Math.round(totalTaxCollected * 100) / 100,
        avgOrderValue: Math.round(avgOrderValue * 100) / 100,
        activeTablesCount,
        activeKotsCount,
        reviewsCount: feedbackAgg._count._all,
        avgRating: Number((feedbackAgg._avg.rating || 0).toFixed(1)),
        loyaltyMembersCount: loyaltyAgg._count._all,
        totalLoyaltyPoints: Math.round(loyaltyAgg._sum.pointsBalance || 0),
      },
      byChannel,
      byPayment,
      outlets: outletRows.sort((a, b) => b.revenue - a.revenue),
      recentOrders: orders.slice(0, 20).map((o) => ({
        id: o.id,
        orderNo: o.orderNo,
        businessName: o.businessProfile.businessName,
        orderType: o.orderType,
        tableLabel: o.table?.label || null,
        status: o.status,
        paymentMode: o.paymentMode,
        grandTotal: o.grandTotal,
        createdAt: o.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET /api/admin/pos-sales error:", error);
    return NextResponse.json({ error: "Failed to load POS sales data" }, { status: 500 });
  }
}
