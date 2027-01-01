import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";

export const dynamic = "force-dynamic";

const createCommissionSchema = z.object({
  property: z.string().trim().min(2).max(160),
  client: z.string().trim().min(2).max(120),
  type: z.string().trim().min(2).max(80).default("Sale Commission"),
  amount: z.number().finite().positive(),
  status: z.enum(["Paid", "Processing", "Pending"]).default("Pending"),
  dealDate: z.string().optional(),
});

const updateCommissionSchema = z.object({
  id: z.string().min(1),
  property: z.string().trim().min(2).max(160).optional(),
  client: z.string().trim().min(2).max(120).optional(),
  type: z.string().trim().min(2).max(80).optional(),
  amount: z.number().finite().positive().optional(),
  status: z.enum(["Paid", "Processing", "Pending"]).optional(),
});

export async function GET() {
  const ctx = await getActiveBusinessContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const commissions = await prisma.commissionRecord.findMany({
    where: { businessProfileId: ctx.activeProfileId },
    orderBy: [{ dealDate: "desc" }, { createdAt: "desc" }],
    take: 200,
  });

  return NextResponse.json(
    { commissions },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(req: NextRequest) {
  const ctx = await getActiveBusinessContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = createCommissionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid commission details" },
        { status: 400 }
      );
    }

    const commission = await prisma.commissionRecord.create({
      data: {
        businessProfileId: ctx.activeProfileId,
        property: parsed.data.property,
        client: parsed.data.client,
        type: parsed.data.type,
        amount: parsed.data.amount,
        status: parsed.data.status,
        dealDate: parsed.data.dealDate ? new Date(parsed.data.dealDate) : new Date(),
      },
    });

    return NextResponse.json({ commission }, { status: 201 });
  } catch (error) {
    console.error("POST /api/commissions error:", error);
    return NextResponse.json({ error: "Failed to save commission" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const ctx = await getActiveBusinessContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = updateCommissionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update" }, { status: 400 });
    }

    const existing = await prisma.commissionRecord.findFirst({
      where: { id: parsed.data.id, businessProfileId: ctx.activeProfileId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Commission not found" }, { status: 404 });
    }

    const commission = await prisma.commissionRecord.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.property !== undefined ? { property: parsed.data.property } : {}),
        ...(parsed.data.client !== undefined ? { client: parsed.data.client } : {}),
        ...(parsed.data.type !== undefined ? { type: parsed.data.type } : {}),
        ...(parsed.data.amount !== undefined ? { amount: parsed.data.amount } : {}),
        ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
      },
    });

    return NextResponse.json({ commission });
  } catch (error) {
    console.error("PATCH /api/commissions error:", error);
    return NextResponse.json({ error: "Failed to update commission" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const ctx = await getActiveBusinessContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  const deleted = await prisma.commissionRecord.deleteMany({
    where: { id, businessProfileId: ctx.activeProfileId },
  });
  if (deleted.count === 0) {
    return NextResponse.json({ error: "Commission not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
