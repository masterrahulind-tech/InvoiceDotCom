import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";
import { buildPaginationMeta, parsePagination } from "@/lib/pagination";

export const dynamic = "force-dynamic";

const createTxnSchema = z.object({
  description: z.string().trim().min(2).max(200),
  type: z.enum(["in", "out"]),
  category: z.string().trim().min(1).max(60).default("General"),
  amount: z.number().finite().positive(),
  txnDate: z.string().optional(),
});

const updateTxnSchema = z.object({
  id: z.string().min(1),
  description: z.string().trim().min(2).max(200).optional(),
  type: z.enum(["in", "out"]).optional(),
  category: z.string().trim().min(1).max(60).optional(),
  amount: z.number().finite().positive().optional(),
});

export async function GET(req: NextRequest) {
  const ctx = await getActiveBusinessContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const { page, limit, skip } = parsePagination(searchParams, 100, 200);
  const where = { businessProfileId: ctx.activeProfileId };

  const [transactions, total] = await Promise.all([
    prisma.cashflowTransaction.findMany({
      where,
      orderBy: [{ txnDate: "desc" }, { createdAt: "desc" }],
      take: limit,
      skip,
    }),
    prisma.cashflowTransaction.count({ where }),
  ]);

  return NextResponse.json(
    { transactions, pagination: buildPaginationMeta(total, page, limit) },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(req: NextRequest) {
  const ctx = await getActiveBusinessContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = createTxnSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid transaction" },
        { status: 400 }
      );
    }

    const transaction = await prisma.cashflowTransaction.create({
      data: {
        businessProfileId: ctx.activeProfileId,
        description: parsed.data.description,
        type: parsed.data.type,
        category: parsed.data.category,
        amount: parsed.data.amount,
        txnDate: parsed.data.txnDate ? new Date(parsed.data.txnDate) : new Date(),
      },
    });

    return NextResponse.json({ transaction }, { status: 201 });
  } catch (error) {
    console.error("POST /api/transactions error:", error);
    return NextResponse.json({ error: "Failed to record transaction" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const ctx = await getActiveBusinessContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = updateTxnSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update" }, { status: 400 });
    }

    const existing = await prisma.cashflowTransaction.findFirst({
      where: { id: parsed.data.id, businessProfileId: ctx.activeProfileId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }

    const transaction = await prisma.cashflowTransaction.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.type !== undefined ? { type: parsed.data.type } : {}),
        ...(parsed.data.category !== undefined ? { category: parsed.data.category } : {}),
        ...(parsed.data.amount !== undefined ? { amount: parsed.data.amount } : {}),
      },
    });

    return NextResponse.json({ transaction });
  } catch (error) {
    console.error("PATCH /api/transactions error:", error);
    return NextResponse.json({ error: "Failed to update transaction" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const ctx = await getActiveBusinessContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  const deleted = await prisma.cashflowTransaction.deleteMany({
    where: { id, businessProfileId: ctx.activeProfileId },
  });
  if (deleted.count === 0) {
    return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
