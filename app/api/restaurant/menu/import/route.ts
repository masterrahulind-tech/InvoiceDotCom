import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";

const importRowSchema = z.object({
  name: z.string().trim().min(1).max(150),
  category: z.string().trim().min(1).max(80).optional().default("General"),
  price: z.coerce.number().finite().min(0),
  foodType: z.enum(["VEG", "NON_VEG", "EGG", "VEGAN"]).optional().default("VEG"),
  taxRate: z.coerce.number().finite().min(0).max(28).optional().default(5),
  shortCode: z.string().trim().max(20).optional().nullable(),
  kitchenStation: z
    .enum(["MAIN", "TANDOOR", "CHINESE", "BAR", "DESSERT"])
    .optional()
    .default("MAIN"),
  description: z.string().trim().max(400).optional().nullable(),
});

const CATEGORY_COLORS = [
  "#6730e3",
  "#2563eb",
  "#059669",
  "#ea580c",
  "#db2777",
  "#0d9488",
  "#ca8a04",
];

export async function POST(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const rawItems = Array.isArray(body?.items) ? body.items : [];
    if (rawItems.length === 0) {
      return NextResponse.json({ error: "No menu items to import" }, { status: 400 });
    }
    if (rawItems.length > 500) {
      return NextResponse.json({ error: "Maximum 500 dishes per import" }, { status: 400 });
    }

    const existingCats = await prisma.menuCategory.findMany({
      where: { businessProfileId: ctx.activeProfileId },
    });
    const catMap = new Map(existingCats.map((c) => [c.name.toLowerCase(), c.id]));

    const existingItems = await prisma.menuItem.findMany({
      where: { businessProfileId: ctx.activeProfileId },
      select: { name: true },
    });
    const existingNames = new Set(existingItems.map((i) => i.name.toLowerCase()));

    let imported = 0;
    let skipped = 0;

    for (const raw of rawItems) {
      const parsed = importRowSchema.safeParse(raw);
      if (!parsed.success) {
        skipped += 1;
        continue;
      }
      const row = parsed.data;
      if (existingNames.has(row.name.toLowerCase())) {
        skipped += 1;
        continue;
      }

      const catKey = row.category.toLowerCase();
      let categoryId = catMap.get(catKey);
      if (!categoryId) {
        const created = await prisma.menuCategory.create({
          data: {
            businessProfileId: ctx.activeProfileId,
            name: row.category,
            color: CATEGORY_COLORS[catMap.size % CATEGORY_COLORS.length],
          },
        });
        categoryId = created.id;
        catMap.set(catKey, categoryId);
      }

      await prisma.menuItem.create({
        data: {
          businessProfileId: ctx.activeProfileId,
          categoryId,
          name: row.name,
          shortCode: row.shortCode ? row.shortCode.toUpperCase() : null,
          description: row.description || null,
          foodType: row.foodType,
          price: row.price,
          taxRate: row.taxRate,
          kitchenStation: row.kitchenStation,
          inStock: true,
        },
      });
      existingNames.add(row.name.toLowerCase());
      imported += 1;
    }

    return NextResponse.json({
      success: true,
      imported,
      skipped,
    });
  } catch (error) {
    console.error("POST /api/restaurant/menu/import error:", error);
    return NextResponse.json({ error: "Failed to import menu" }, { status: 500 });
  }
}
