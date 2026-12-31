import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const range = searchParams.get("range") || "30d";

    let fromDate: Date | undefined;
    const now = Date.now();
    if (range === "today") {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      fromDate = d;
    } else if (range === "7d") {
      fromDate = new Date(now - 7 * 24 * 60 * 60 * 1000);
    } else if (range === "30d") {
      fromDate = new Date(now - 30 * 24 * 60 * 60 * 1000);
    }

    const [orders, expenses, feedbacks, kotsCount, tables] = await Promise.all([
      prisma.restaurantOrder.findMany({
        where: {
          businessProfileId: ctx.activeProfileId,
          status: "SETTLED",
          ...(fromDate ? { settledAt: { gte: fromDate } } : {}),
        },
        include: { items: true },
        orderBy: { settledAt: "desc" },
      }),
      prisma.expense.findMany({
        where: {
          businessProfileId: ctx.activeProfileId,
          ...(fromDate ? { date: { gte: fromDate } } : {}),
        },
        select: { amount: true, taxAmount: true },
      }),
      prisma.customerFeedback.findMany({
        where: {
          businessProfileId: ctx.activeProfileId,
          ...(fromDate ? { createdAt: { gte: fromDate } } : {}),
        },
        select: { rating: true, redirectedToGoogle: true },
      }),
      prisma.kitchenTicket.count({
        where: {
          businessProfileId: ctx.activeProfileId,
          ...(fromDate ? { printedAt: { gte: fromDate } } : {}),
        },
      }),
      prisma.restaurantTable.findMany({
        where: { businessProfileId: ctx.activeProfileId },
        select: { status: true },
      }),
    ]);

    const totalRevenue = orders.reduce((s, o) => s + o.grandTotal, 0);
    const totalTax = orders.reduce((s, o) => s + o.taxAmount, 0);
    const totalDiscounts = orders.reduce((s, o) => s + o.discountAmount + o.loyaltyDiscount, 0);
    const totalLoyaltyDiscount = orders.reduce((s, o) => s + o.loyaltyDiscount, 0);
    const totalLoyaltyPointsIssued = orders.reduce((s, o) => s + o.loyaltyPointsEarned, 0);
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const netProfit = totalRevenue - totalExpenses;
    const avgOrderValue = orders.length > 0 ? totalRevenue / orders.length : 0;

    // Order Type split
    const byType = {
      DINE_IN: { count: 0, revenue: 0 },
      TAKEAWAY: { count: 0, revenue: 0 },
      DELIVERY: { count: 0, revenue: 0 },
    };
    const byPayment: Record<string, { count: number; revenue: number }> = {};
    const dishMap = new Map<string, { name: string; qty: number; revenue: number }>();
    const hourly = Array.from({ length: 24 }, (_, hour) => ({ hour, revenue: 0, orders: 0 }));

    for (const o of orders) {
      const tKey = o.orderType as keyof typeof byType;
      if (byType[tKey]) {
        byType[tKey].count += 1;
        byType[tKey].revenue += o.grandTotal;
      }

      const pm = (o.paymentMode || "cash").toLowerCase();
      if (!byPayment[pm]) byPayment[pm] = { count: 0, revenue: 0 };
      byPayment[pm].count += 1;
      byPayment[pm].revenue += o.grandTotal;

      const hr = new Date(o.settledAt || o.createdAt).getHours();
      hourly[hr].revenue += o.grandTotal;
      hourly[hr].orders += 1;

      for (const it of o.items) {
        const cur = dishMap.get(it.nameSnapshot) || { name: it.nameSnapshot, qty: 0, revenue: 0 };
        cur.qty += it.qty;
        cur.revenue += it.qty * it.unitPrice;
        dishMap.set(it.nameSnapshot, cur);
      }
    }

    const topDishes = Array.from(dishMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8);

    const avgRating =
      feedbacks.length > 0
        ? Math.round((feedbacks.reduce((s, f) => s + f.rating, 0) / feedbacks.length) * 10) / 10
        : 0;

    return NextResponse.json({
      range,
      summary: {
        ordersCount: orders.length,
        kotsCount,
        totalRevenue,
        totalTax,
        totalDiscounts,
        totalLoyaltyDiscount,
        totalLoyaltyPointsIssued,
        totalExpenses,
        netProfit,
        avgOrderValue,
        avgRating,
        reviewsCount: feedbacks.length,
        googleRedirects: feedbacks.filter((f) => f.redirectedToGoogle).length,
        totalTables: tables.length,
        occupiedTables: tables.filter((t) => t.status === "OCCUPIED" || t.status === "BILL_PRINTED").length,
      },
      byType,
      byPayment,
      topDishes,
      hourly: hourly.filter((h) => h.hour >= 8 && h.hour <= 23),
    });
  } catch (error) {
    console.error("GET /api/restaurant/reports error:", error);
    return NextResponse.json({ error: "Failed to load reports" }, { status: 500 });
  }
}
