import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const range = searchParams.get("range") || "30d";
    const mode = (searchParams.get("mode") || "all").toLowerCase();
    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const includeExpenses = searchParams.get("expenses") !== "false";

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

    const [orders, expenses] = await Promise.all([
      prisma.restaurantOrder.findMany({
        where: {
          businessProfileId: ctx.activeProfileId,
          status: "SETTLED",
          ...(fromDate ? { settledAt: { gte: fromDate } } : {}),
        },
        include: {
          table: { select: { label: true } },
        },
        orderBy: { settledAt: "asc" },
      }),
      includeExpenses
        ? prisma.expense.findMany({
            where: {
              businessProfileId: ctx.activeProfileId,
              ...(fromDate ? { date: { gte: fromDate } } : {}),
            },
            orderBy: { date: "asc" },
          })
        : Promise.resolve([]),
    ]);

    type RawEntry = {
      id: string;
      timestamp: string;
      refNo: string;
      entryType: "CREDIT" | "DEBIT";
      particulars: string;
      subText: string;
      mode: string;
      cashAmount: number;
      upiAmount: number;
      cardAmount: number;
      credit: number;
      debit: number;
    };

    const rawEntries: RawEntry[] = [];

    let totalCashIn = 0;
    let totalUpiIn = 0;
    let totalCardIn = 0;
    let totalCredits = 0;
    let totalDebits = 0;

    for (const o of orders) {
      const pm = (o.paymentMode || "cash").toLowerCase();
      let cashPart = 0;
      let upiPart = 0;
      let cardPart = 0;

      if (pm === "cash") cashPart = o.grandTotal;
      else if (pm === "upi") upiPart = o.grandTotal;
      else if (pm === "card") cardPart = o.grandTotal;
      else if (pm === "split") {
        cashPart = o.splitCashAmount || 0;
        upiPart = o.splitUpiAmount || Math.max(0, o.grandTotal - cashPart);
      }

      totalCashIn += cashPart;
      totalUpiIn += upiPart;
      totalCardIn += cardPart;
      totalCredits += o.grandTotal;

      const discountNotes: string[] = [];
      if (o.couponCode && o.couponDiscount > 0) {
        discountNotes.push(`Coupon ${o.couponCode} -₹${o.couponDiscount.toFixed(0)}`);
      }
      if (o.loyaltyDiscount > 0) {
        discountNotes.push(`Loyalty -₹${o.loyaltyDiscount.toFixed(0)}`);
      }
      if (o.discountAmount > 0) {
        discountNotes.push(`Disc -₹${o.discountAmount.toFixed(0)}`);
      }

      rawEntries.push({
        id: `ord-${o.id}`,
        timestamp: (o.settledAt || o.createdAt).toISOString(),
        refNo: o.orderNo,
        entryType: "CREDIT",
        particulars: `${o.customerName || "Walk-in Guest"}${o.customerPhone ? ` (${o.customerPhone})` : ""}`,
        subText: `${o.orderType.replace("_", " ")}${o.table ? ` · ${o.table.label}` : ""}${
          discountNotes.length ? ` · ${discountNotes.join(", ")}` : ""
        }`,
        mode: pm,
        cashAmount: cashPart,
        upiAmount: upiPart,
        cardAmount: cardPart,
        credit: o.grandTotal,
        debit: 0,
      });
    }

    for (const e of expenses) {
      totalDebits += e.amount;
      rawEntries.push({
        id: `exp-${e.id}`,
        timestamp: e.date.toISOString(),
        refNo: "EXP",
        entryType: "DEBIT",
        particulars: `${e.category}${e.vendorName ? ` · ${e.vendorName}` : ""}`,
        subText: e.notes || "Outlet / Kitchen Expense",
        mode: (e.paymentMode || "cash").toLowerCase(),
        cashAmount: 0,
        upiAmount: 0,
        cardAmount: 0,
        credit: 0,
        debit: e.amount,
      });
    }

    // Sort chronologically ascending to compute exact bank-statement running balance
    rawEntries.sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    let runningBalance = 0;
    const withBalance = rawEntries.map((row) => {
      runningBalance = Math.round((runningBalance + row.credit - row.debit) * 100) / 100;
      return { ...row, balance: runningBalance };
    });

    // Apply mode & search filters after computing true running balance, then return newest first
    const filtered = withBalance
      .filter((r) => {
        if (mode !== "all" && r.mode !== mode) return false;
        if (q) {
          return `${r.refNo} ${r.particulars} ${r.subText} ${r.mode}`
            .toLowerCase()
            .includes(q);
        }
        return true;
      })
      .reverse();

    return NextResponse.json({
      range,
      summary: {
        totalCredits: Math.round(totalCredits * 100) / 100,
        totalDebits: Math.round(totalDebits * 100) / 100,
        netBalance: Math.round((totalCredits - totalDebits) * 100) / 100,
        totalCashIn: Math.round(totalCashIn * 100) / 100,
        totalUpiIn: Math.round(totalUpiIn * 100) / 100,
        totalCardIn: Math.round(totalCardIn * 100) / 100,
        entriesCount: filtered.length,
      },
      entries: filtered,
    });
  } catch (error) {
    console.error("GET /api/restaurant/ledger error:", error);
    return NextResponse.json({ error: "Failed to load payment ledger" }, { status: 500 });
  }
}
