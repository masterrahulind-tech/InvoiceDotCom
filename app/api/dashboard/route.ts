import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";
import { cachedFetch } from "@/lib/redis";

export async function GET() {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const businessProfileId = ctx.activeProfileId;

    const payload = await cachedFetch(`dashboard:${businessProfileId}`, 30, async () => {
      const [profile, invoices, parties, items, expenses, branchesCount] =
      await Promise.all([
        prisma.businessProfile.findUnique({
          where: { id: businessProfileId },
          select: {
            id: true,
            businessName: true,
            businessType: true,
            vertical: true,
            gstin: true,
            pan: true,
            stateCode: true,
            address: true,
            country: true,
            currency: true,
            taxSystem: true,
            upiId: true,
            isVerified: true,
            createdAt: true,
            subscription: {
              select: {
                status: true,
                plan: { select: { name: true } },
              },
            },
          },
        }),
        prisma.invoice.findMany({
          where: { businessProfileId },
          select: {
            id: true,
            invoiceNo: true,
            documentType: true,
            status: true,
            taxableAmount: true,
            cgstAmount: true,
            sgstAmount: true,
            igstAmount: true,
            totalAmount: true,
            paidAmount: true,
            dueDate: true,
            createdAt: true,
            client: { select: { id: true, name: true, phone: true } },
          },
          orderBy: { createdAt: "desc" },
        }),
        prisma.client.findMany({
          where: { businessProfileId },
          select: {
            id: true,
            name: true,
            partyType: true,
            openingBalance: true,
            balanceType: true,
          },
        }),
        prisma.item.findMany({
          where: { businessProfileId },
          select: {
            id: true,
            name: true,
            sku: true,
            unit: true,
            stockQty: true,
            lowStockThreshold: true,
            purchasePrice: true,
            salePrice: true,
          },
          orderBy: { stockQty: "asc" },
        }),
        prisma.expense.findMany({
          where: { businessProfileId },
          select: {
            id: true,
            category: true,
            amount: true,
            taxAmount: true,
            vendorName: true,
            date: true,
          },
          orderBy: { date: "desc" },
        }),
        prisma.branch.count({ where: { businessProfileId } }),
      ]);

    if (!profile) {
      return NextResponse.json({ error: "Business profile not found" }, { status: 404 });
    }

    const billedInvoices = invoices.filter(
      (i) => i.documentType === "INVOICE" && i.status !== "draft" && i.status !== "refunded"
    );

    const totalSales = billedInvoices.reduce((s, i) => s + i.totalAmount, 0);
    const totalCollected = billedInvoices.reduce((s, i) => s + i.paidAmount, 0);
    const totalReceivable = billedInvoices.reduce(
      (s, i) => s + Math.max(0, i.totalAmount - i.paidAmount),
      0
    );
    const totalOutputGst = billedInvoices.reduce(
      (s, i) => s + i.cgstAmount + i.sgstAmount + i.igstAmount,
      0
    );

    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const totalInputGst = expenses.reduce((s, e) => s + e.taxAmount, 0);

    const invoiceStatusCounts = {
      draft: invoices.filter((i) => i.status === "draft").length,
      pending: invoices.filter((i) => i.status === "pending").length,
      partially_paid: invoices.filter((i) => i.status === "partially_paid").length,
      paid: invoices.filter((i) => i.status === "paid").length,
      overdue: invoices.filter((i) => i.status === "overdue").length,
    };

    const lowStockItems = items.filter((i) => i.stockQty <= i.lowStockThreshold);
    const totalStockValue = items.reduce(
      (s, i) => s + Math.max(0, i.stockQty) * i.purchasePrice,
      0
    );

    let restaurantStats: {
      totalTables: number;
      occupiedTables: number;
      activeKots: number;
      dineInCount: number;
      takeawayCount: number;
      deliveryCount: number;
      settledOrdersCount: number;
      menuItemsCount: number;
      outOfStockMenuItems: Array<{ id: string; name: string; price: number; foodType: string }>;
    } | null = null;

    if (profile.vertical === "restaurant") {
      const [
        totalTables,
        occupiedTables,
        activeKots,
        ordersByType,
        settledOrdersCount,
        menuItemsCount,
        outOfStockMenuItems,
      ] = await Promise.all([
        prisma.restaurantTable.count({ where: { businessProfileId } }),
        prisma.restaurantTable.count({
          where: { businessProfileId, status: { in: ["OCCUPIED", "BILL_PRINTED"] } },
        }),
        prisma.kitchenTicket.count({
          where: { businessProfileId, status: { in: ["NEW", "PREPARING", "READY"] } },
        }),
        prisma.restaurantOrder.groupBy({
          by: ["orderType"],
          where: { businessProfileId, status: { not: "CANCELLED" } },
          _count: { _all: true },
        }),
        prisma.restaurantOrder.count({
          where: { businessProfileId, status: "SETTLED" },
        }),
        prisma.menuItem.count({ where: { businessProfileId } }),
        prisma.menuItem.findMany({
          where: { businessProfileId, inStock: false },
          select: { id: true, name: true, price: true, foodType: true },
          take: 6,
          orderBy: { updatedAt: "desc" },
        }),
      ]);

      const typeCount = (t: string) =>
        ordersByType.find((o) => o.orderType === t)?._count._all ?? 0;

      restaurantStats = {
        totalTables,
        occupiedTables,
        activeKots,
        dineInCount: typeCount("DINE_IN"),
        takeawayCount: typeCount("TAKEAWAY"),
        deliveryCount: typeCount("DELIVERY"),
        settledOrdersCount,
        menuItemsCount,
        outOfStockMenuItems,
      };
    }

      return {
        profile: {
          ...profile,
          planName: profile.subscription?.plan?.name || "Free",
          branchesCount,
        },
        stats: {
          totalInvoices: billedInvoices.length,
          totalDocuments: invoices.length,
          totalSales,
          totalCollected,
          totalReceivable,
          totalOutputGst,
          totalExpenses,
          totalInputGst,
          netGstPayable: Math.max(0, totalOutputGst - totalInputGst),
          estimatedProfit: totalSales - totalExpenses,
          totalParties: parties.length,
          customersCount: parties.filter((p) => p.partyType === "customer").length,
          suppliersCount: parties.filter((p) => p.partyType === "supplier").length,
          totalItems: items.length,
          lowStockCount: lowStockItems.length,
          totalStockValue,
        },
        invoiceStatusCounts,
        restaurantStats,
        recentInvoices: invoices.slice(0, 6),
        lowStockItems: lowStockItems.slice(0, 5),
        recentExpenses: expenses.slice(0, 5),
      };
    });

    return NextResponse.json(payload);
  } catch (error) {
    console.error("GET /api/dashboard error:", error);
    return NextResponse.json(
      { error: "Failed to load dashboard data" },
      { status: 500 }
    );
  }
}
