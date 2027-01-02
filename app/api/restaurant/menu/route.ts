import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";
import { getBestSellerMap } from "@/lib/restaurant-bestseller";
import { cachedFetch, cacheDel } from "@/lib/redis";

const categorySchema = z.object({
  kind: z.literal("category"),
  name: z.string().trim().min(1).max(80),
  color: z.string().trim().max(20).optional().default("#6730e3"),
});

const SAFE_IMAGE_RE = /^(https?:\/\/|data:image\/(png|jpeg|jpg|webp|gif);base64,)/i;

const itemSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().trim().min(1).max(150),
  shortCode: z.string().trim().max(20).optional().nullable(),
  description: z.string().trim().max(400).optional().nullable(),
  foodType: z.enum(["VEG", "NON_VEG", "EGG", "VEGAN"]).optional().default("VEG"),
  imageUrl: z
    .string()
    .trim()
    .max(700_000)
    .optional()
    .nullable()
    .refine((v) => !v || SAFE_IMAGE_RE.test(v), "Invalid image URL or format"),
  price: z.coerce.number().finite().min(0),
  taxRate: z.coerce.number().finite().min(0).max(28).optional().default(5),
  hsnCode: z.string().trim().max(20).optional().default("996331"),
  kitchenStation: z
    .enum(["MAIN", "TANDOOR", "CHINESE", "BAR", "DESSERT"])
    .optional()
    .default("MAIN"),
  inStock: z.boolean().optional().default(true),
});

const updateItemSchema = itemSchema.partial().extend({
  id: z.string().min(1),
});

export async function GET() {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const payload = await cachedFetch(`menu:${ctx.activeProfileId}`, 60, async () => {
      const [categories, itemsRaw, bestSellerMap] = await Promise.all([
        prisma.menuCategory.findMany({
          where: { businessProfileId: ctx.activeProfileId },
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        }),
        prisma.menuItem.findMany({
          where: { businessProfileId: ctx.activeProfileId },
          include: { category: { select: { id: true, name: true, color: true } } },
          orderBy: { name: "asc" },
        }),
        getBestSellerMap(ctx.activeProfileId),
      ]);

      const items = itemsRaw.map((item) => {
        const bs = bestSellerMap.get(item.id);
        return {
          ...item,
          totalOrderedQty: bs?.totalOrderedQty ?? 0,
          orderCount: bs?.orderCount ?? 0,
          revenue: bs?.revenue ?? 0,
          bestSellerRank: bs?.bestSellerRank ?? null,
          isBestSeller: bs?.isBestSeller ?? false,
        };
      });

      const bestSellerCount = items.filter((i) => i.isBestSeller).length;
      return { categories, items, bestSellerCount };
    });

    return NextResponse.json(payload);
  } catch (error) {
    console.error("GET /api/restaurant/menu error:", error);
    return NextResponse.json({ error: "Failed to load menu" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();

    if (body?.kind === "category") {
      const parsed = categorySchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid category" }, { status: 400 });
      }
      const category = await prisma.menuCategory.create({
        data: {
          businessProfileId: ctx.activeProfileId,
          name: parsed.data.name,
          color: parsed.data.color,
        },
      });
      return NextResponse.json({ category }, { status: 201 });
    }

    const parsed = itemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid menu item", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const ownedCat = await prisma.menuCategory.findFirst({
      where: { id: parsed.data.categoryId, businessProfileId: ctx.activeProfileId },
      select: { id: true },
    });
    if (!ownedCat) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    const item = await prisma.menuItem.create({
      data: {
        businessProfileId: ctx.activeProfileId,
        categoryId: ownedCat.id,
        name: parsed.data.name,
        shortCode: parsed.data.shortCode ? parsed.data.shortCode.toUpperCase() : null,
        description: parsed.data.description || null,
        foodType: parsed.data.foodType,
        imageUrl: parsed.data.imageUrl || null,
        price: parsed.data.price,
        taxRate: parsed.data.taxRate,
        hsnCode: parsed.data.hsnCode,
        kitchenStation: parsed.data.kitchenStation,
        inStock: parsed.data.inStock,
      },
      include: { category: { select: { id: true, name: true, color: true } } },
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    console.error("POST /api/restaurant/menu error:", error);
    return NextResponse.json({ error: "Failed to save menu entry" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();

    if (body?.kind === "category") {
      const catUpdateSchema = z.object({
        id: z.string().min(1),
        name: z.string().trim().min(1).max(80),
        color: z.string().trim().max(20).optional(),
      });
      const parsedCat = catUpdateSchema.safeParse(body);
      if (!parsedCat.success) {
        return NextResponse.json({ error: "Invalid category update" }, { status: 400 });
      }
      const existingCat = await prisma.menuCategory.findFirst({
        where: { id: parsedCat.data.id, businessProfileId: ctx.activeProfileId },
      });
      if (!existingCat) {
        return NextResponse.json({ error: "Category not found" }, { status: 404 });
      }
      const category = await prisma.menuCategory.update({
        where: { id: existingCat.id },
        data: {
          name: parsedCat.data.name,
          ...(parsedCat.data.color !== undefined ? { color: parsedCat.data.color } : {}),
        },
      });
      return NextResponse.json({ category });
    }

    const parsed = updateItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid item update" }, { status: 400 });
    }

    const existing = await prisma.menuItem.findFirst({
      where: { id: parsed.data.id, businessProfileId: ctx.activeProfileId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Menu item not found" }, { status: 404 });
    }

    if (parsed.data.categoryId) {
      const cat = await prisma.menuCategory.findFirst({
        where: { id: parsed.data.categoryId, businessProfileId: ctx.activeProfileId },
        select: { id: true },
      });
      if (!cat) return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    const item = await prisma.menuItem.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.categoryId !== undefined ? { categoryId: parsed.data.categoryId } : {}),
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.shortCode !== undefined
          ? { shortCode: parsed.data.shortCode ? parsed.data.shortCode.toUpperCase() : null }
          : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.foodType !== undefined ? { foodType: parsed.data.foodType } : {}),
        ...(parsed.data.imageUrl !== undefined ? { imageUrl: parsed.data.imageUrl || null } : {}),
        ...(parsed.data.price !== undefined ? { price: parsed.data.price } : {}),
        ...(parsed.data.taxRate !== undefined ? { taxRate: parsed.data.taxRate } : {}),
        ...(parsed.data.kitchenStation !== undefined
          ? { kitchenStation: parsed.data.kitchenStation }
          : {}),
        ...(parsed.data.inStock !== undefined ? { inStock: parsed.data.inStock } : {}),
      },
      include: { category: { select: { id: true, name: true, color: true } } },
    });

    await cacheDel(`menu:${ctx.activeProfileId}`);
    return NextResponse.json({ item });
  } catch (error) {
    console.error("PATCH /api/restaurant/menu error:", error);
    return NextResponse.json({ error: "Failed to update menu item" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const kind = searchParams.get("kind");
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    if (kind === "category") {
      await prisma.menuCategory.deleteMany({
        where: { id, businessProfileId: ctx.activeProfileId },
      });
    } else {
      await prisma.menuItem.deleteMany({
        where: { id, businessProfileId: ctx.activeProfileId },
      });
    }

    await cacheDel(`menu:${ctx.activeProfileId}`);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/restaurant/menu error:", error);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
