import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";
import { checkServiceAccess } from "@/lib/server-entitlements";
import { buildPaginationMeta, parsePagination } from "@/lib/pagination";
import { cacheDel } from "@/lib/redis";

const createExpenseSchema = z.object({
  category: z.string().trim().min(1, "Category is required").max(100),
  amount: z.coerce.number().finite().positive("Amount must be greater than zero"),
  taxAmount: z.coerce.number().finite().min(0).optional().default(0),
  vendorName: z.string().trim().max(200).optional().nullable(),
  gstin: z.string().trim().max(20).optional().nullable(),
  paymentMode: z
    .enum(["cash", "upi", "bank", "card", "cheque", "other"])
    .optional()
    .default("cash"),
  date: z.string().optional(),
  notes: z.string().trim().max(500).optional().nullable(),
});

export async function GET(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const access = await checkServiceAccess(ctx.activeProfileId, "expenses");
    if (!access.allowed) {
      return NextResponse.json(
        { error: `Expenses module is locked on your ${access.planName} plan.`, code: "SERVICE_RESTRICTED" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const category = (searchParams.get("category") || "").trim();
    const { page, limit, skip } = parsePagination(searchParams, 50, 200);

    const where = {
      businessProfileId: ctx.activeProfileId,
      ...(category ? { category } : {}),
    };

    const [expenses, total, agg] = await Promise.all([
      prisma.expense.findMany({
        where,
        orderBy: { date: "desc" },
        take: limit,
        skip,
      }),
      prisma.expense.count({ where }),
      prisma.expense.aggregate({
        where,
        _sum: { amount: true, taxAmount: true },
        _count: { id: true },
      }),
    ]);

    return NextResponse.json({
      expenses,
      pagination: buildPaginationMeta(total, page, limit),
      summary: {
        totalExpensesCount: agg._count.id,
        totalExpense: agg._sum.amount ?? 0,
        totalInputGst: agg._sum.taxAmount ?? 0,
      },
    });
  } catch (error) {
    console.error("GET /api/expenses error:", error);
    return NextResponse.json({ error: "Failed to fetch expenses" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const access = await checkServiceAccess(ctx.activeProfileId, "expenses");
    if (!access.allowed) {
      return NextResponse.json(
        { error: `Expenses module is locked on your ${access.planName} plan.`, code: "SERVICE_RESTRICTED" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = createExpenseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid expense data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const parsedDate = data.date ? new Date(data.date) : new Date();
    if (Number.isNaN(parsedDate.getTime())) {
      return NextResponse.json({ error: "Invalid date" }, { status: 400 });
    }

    const expense = await prisma.expense.create({
      data: {
        businessProfileId: ctx.activeProfileId,
        category: data.category,
        amount: data.amount,
        taxAmount: data.taxAmount,
        vendorName: data.vendorName || null,
        gstin: data.gstin ? data.gstin.toUpperCase() : null,
        paymentMode: data.paymentMode,
        date: parsedDate,
        notes: data.notes || null,
      },
    });

    await cacheDel(`dashboard:${ctx.activeProfileId}`);

    return NextResponse.json(expense, { status: 201 });
  } catch (error) {
    console.error("POST /api/expenses error:", error);
    return NextResponse.json({ error: "Failed to create expense" }, { status: 500 });
  }
}
