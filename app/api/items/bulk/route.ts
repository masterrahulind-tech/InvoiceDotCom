import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";

const MAX_BULK_ITEMS = 500;

const bulkItemSchema = z.object({
  sku: z.string().trim().max(100).optional(),
  name: z.string().trim().min(1, "Item Name is missing").max(200),
  category: z.string().trim().max(100).optional().default("General"),
  unit: z.string().trim().max(30).optional().default("Pcs"),
  hsnCode: z.coerce.string().trim().max(20).optional().default(""),
  mrp: z.coerce.number().finite().min(0).optional(),
  MRP: z.coerce.number().finite().min(0).optional(),
  salePrice: z.coerce.number().finite().min(0).optional(),
  "Sale Price": z.coerce.number().finite().min(0).optional(),
  purchasePrice: z.coerce.number().finite().min(0).optional(),
  "Purchase Price": z.coerce.number().finite().min(0).optional(),
  taxRate: z.coerce.number().finite().min(0).max(100).optional().default(18),
  stockQty: z.coerce.number().finite().min(0).optional().default(0),
  lowStockThreshold: z.coerce.number().finite().min(0).optional().default(10),
});

export async function POST(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const items = await req.json();
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "No items provided for upload." }, { status: 400 });
    }
    if (items.length > MAX_BULK_ITEMS) {
      return NextResponse.json(
        { error: `Maximum ${MAX_BULK_ITEMS} items allowed per upload.` },
        { status: 400 }
      );
    }

    const results = [];
    const errors: Array<{ row: number; item: string; error: string }> = [];

    for (let i = 0; i < items.length; i++) {
      const rawRow = items[i] as Record<string, unknown>;
      const parsed = bulkItemSchema.safeParse(rawRow);
      if (!parsed.success) {
        errors.push({
          row: i + 1,
          item: String(rawRow?.name || "Unknown"),
          error: "Invalid item fields",
        });
        continue;
      }

      const row = parsed.data;
      try {
        const sku = row.sku || `SKU-${Date.now().toString().slice(-6)}-${i}`;
        const existing = await prisma.item.findFirst({
          where: { sku, businessProfileId: ctx.activeProfileId },
          select: { id: true },
        });
        if (existing) {
          errors.push({
            row: i + 1,
            item: row.name,
            error: `Item with SKU ${sku} already exists.`,
          });
          continue;
        }

        const item = await prisma.item.create({
          data: {
            businessProfileId: ctx.activeProfileId,
            sku,
            name: row.name,
            category: row.category,
            unit: row.unit,
            hsnCode: row.hsnCode,
            mrp: row.mrp ?? row.MRP ?? 0,
            salePrice: row.salePrice ?? row["Sale Price"] ?? 0,
            purchasePrice: row.purchasePrice ?? row["Purchase Price"] ?? 0,
            taxRate: row.taxRate,
            stockQty: row.stockQty,
            lowStockThreshold: row.lowStockThreshold,
            ...(row.stockQty > 0
              ? {
                  stockMovements: {
                    create: {
                      changeQty: row.stockQty,
                      movementType: "purchase",
                      notes: "Bulk Import Opening Stock",
                    },
                  },
                }
              : {}),
          },
        });

        results.push(item);
      } catch (err) {
        console.error(`Bulk upload row ${i + 1} error:`, err);
        errors.push({ row: i + 1, item: row.name, error: "Failed to import row" });
      }
    }

    return NextResponse.json({
      success: true,
      imported: results.length,
      failed: errors.length,
      errors,
    });
  } catch (error) {
    console.error("Bulk upload error:", error);
    return NextResponse.json({ error: "Failed to process bulk upload" }, { status: 500 });
  }
}
