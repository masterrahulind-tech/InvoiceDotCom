import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";
import { buildPaginationMeta, parsePagination } from "@/lib/pagination";

const createItemSchema = z.object({
  sku: z.string().trim().max(100).optional().nullable(),
  name: z.string().trim().min(1, "Item name is required").max(200),
  category: z.string().trim().max(100).optional().default("General"),
  unit: z.string().trim().max(30).optional().default("Pcs"),
  hsnCode: z.string().trim().max(20).optional().nullable(),
  mrp: z.coerce.number().finite().min(0).optional().default(0),
  salePrice: z.coerce.number().finite().min(0).optional().default(0),
  purchasePrice: z.coerce.number().finite().min(0).optional().default(0),
  taxRate: z.coerce.number().finite().min(0).max(100).optional().default(18),
  stockQty: z.coerce.number().finite().min(0).optional().default(0),
  lowStockThreshold: z.coerce.number().finite().min(0).optional().default(10),
});

export async function GET(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const search = (searchParams.get("search") || "").trim();
    const category = (searchParams.get("category") || "").trim();
    const lowStockOnly = searchParams.get("lowStock") === "true";
    const { page, limit, skip } = parsePagination(searchParams, 100, 300);

    const where = {
      businessProfileId: ctx.activeProfileId,
      ...(search ? { name: { contains: search, mode: "insensitive" as const } } : {}),
      ...(category ? { category } : {}),
    };

    const [items, total, allSummaryRows] = await Promise.all([
      prisma.item.findMany({
        where,
        include: {
          stockMovements: {
            take: 5,
            orderBy: { createdAt: "desc" },
          },
        },
        orderBy: { name: "asc" },
        take: limit,
        skip,
      }),
      prisma.item.count({ where }),
      prisma.item.findMany({
        where,
        select: {
          stockQty: true,
          purchasePrice: true,
          salePrice: true,
          lowStockThreshold: true,
        },
      }),
    ]);

    const filteredItems = lowStockOnly
      ? items.filter((item) => item.stockQty <= item.lowStockThreshold)
      : items;

    const totalItemsCount = allSummaryRows.length;
    const totalStockQty = allSummaryRows.reduce((acc, item) => acc + item.stockQty, 0);
    const totalStockValuation = allSummaryRows.reduce(
      (acc, item) => acc + item.stockQty * item.purchasePrice,
      0
    );
    const totalRetailValuation = allSummaryRows.reduce(
      (acc, item) => acc + item.stockQty * item.salePrice,
      0
    );
    const lowStockCount = allSummaryRows.filter(
      (item) => item.stockQty <= item.lowStockThreshold
    ).length;

    return NextResponse.json({
      items: filteredItems,
      pagination: buildPaginationMeta(total, page, limit),
      summary: {
        totalItemsCount,
        totalStockQty,
        totalStockValuation,
        totalRetailValuation,
        lowStockCount,
      },
    });
  } catch (error) {
    console.error("GET /api/items error:", error);
    return NextResponse.json({ error: "Failed to fetch items" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = createItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid item data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const item = await prisma.item.create({
      data: {
        businessProfileId: ctx.activeProfileId,
        sku: data.sku || `SKU-${Date.now().toString().slice(-6)}`,
        name: data.name,
        category: data.category,
        unit: data.unit,
        hsnCode: data.hsnCode || null,
        mrp: data.mrp,
        salePrice: data.salePrice,
        purchasePrice: data.purchasePrice,
        taxRate: data.taxRate,
        stockQty: data.stockQty,
        lowStockThreshold: data.lowStockThreshold,
        stockMovements: {
          create: {
            changeQty: data.stockQty,
            movementType: "purchase",
            notes: "Initial stock quantity added",
          },
        },
      },
    });

    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error("POST /api/items error:", error);
    return NextResponse.json({ error: "Failed to create item" }, { status: 500 });
  }
}
