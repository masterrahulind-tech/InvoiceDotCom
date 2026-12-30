import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";

const updateItemSchema = z.object({
  sku: z.string().trim().max(100).optional().nullable(),
  name: z.string().trim().min(1).max(200).optional(),
  category: z.string().trim().max(100).optional(),
  unit: z.string().trim().max(30).optional(),
  hsnCode: z.string().trim().max(20).optional().nullable(),
  mrp: z.coerce.number().finite().min(0).optional(),
  salePrice: z.coerce.number().finite().min(0).optional(),
  purchasePrice: z.coerce.number().finite().min(0).optional(),
  taxRate: z.coerce.number().finite().min(0).max(100).optional(),
  lowStockThreshold: z.coerce.number().finite().min(0).optional(),
  adjustStock: z.coerce.number().finite().optional(),
  adjustNotes: z.string().trim().max(300).optional(),
});

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const item = await prisma.item.findFirst({
      where: { id, businessProfileId: ctx.activeProfileId },
      include: {
        stockMovements: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!item) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    return NextResponse.json(item);
  } catch (error) {
    console.error("GET /api/items/[id] error:", error);
    return NextResponse.json({ error: "Failed to fetch item" }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const existingItem = await prisma.item.findFirst({
      where: { id, businessProfileId: ctx.activeProfileId },
    });

    if (!existingItem) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = updateItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid item data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    let updatedStockQty = existingItem.stockQty;
    let createMovement: {
      changeQty: number;
      movementType: string;
      notes: string;
    } | null = null;

    if (data.adjustStock !== undefined && data.adjustStock !== 0) {
      const diff = data.adjustStock;
      updatedStockQty = existingItem.stockQty + diff;
      createMovement = {
        changeQty: diff,
        movementType: diff > 0 ? "purchase" : "adjustment",
        notes: data.adjustNotes || "Manual stock adjustment",
      };
    }

    const item = await prisma.item.update({
      where: { id },
      data: {
        ...(data.sku !== undefined ? { sku: data.sku } : {}),
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.category !== undefined ? { category: data.category } : {}),
        ...(data.unit !== undefined ? { unit: data.unit } : {}),
        ...(data.hsnCode !== undefined ? { hsnCode: data.hsnCode } : {}),
        ...(data.mrp !== undefined ? { mrp: data.mrp } : {}),
        ...(data.salePrice !== undefined ? { salePrice: data.salePrice } : {}),
        ...(data.purchasePrice !== undefined ? { purchasePrice: data.purchasePrice } : {}),
        ...(data.taxRate !== undefined ? { taxRate: data.taxRate } : {}),
        ...(data.lowStockThreshold !== undefined
          ? { lowStockThreshold: data.lowStockThreshold }
          : {}),
        stockQty: updatedStockQty,
        ...(createMovement ? { stockMovements: { create: createMovement } } : {}),
      },
    });

    return NextResponse.json(item);
  } catch (error) {
    console.error("PUT /api/items/[id] error:", error);
    return NextResponse.json({ error: "Failed to update item" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const existingItem = await prisma.item.findFirst({
      where: { id, businessProfileId: ctx.activeProfileId },
      select: { id: true },
    });

    if (!existingItem) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    await prisma.item.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/items/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete item" }, { status: 500 });
  }
}
