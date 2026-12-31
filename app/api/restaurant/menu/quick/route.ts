import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";

const quickItemSchema = z.object({
  name: z.string().trim().min(1, "Item name is required").max(150),
  salePrice: z.coerce.number().finite().positive("Enter a valid price"),
  taxInclusive: z.boolean().optional().default(true),
  taxRate: z.coerce.number().finite().min(0).max(28).optional().default(5),
  foodType: z.enum(["VEG", "NON_VEG", "EGG", "VEGAN"]).optional().default("VEG"),
  kitchenStation: z
    .enum(["MAIN", "TANDOOR", "CHINESE", "BAR", "DESSERT"])
    .optional()
    .default("MAIN"),
});

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export async function POST(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = quickItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid quick item", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { name, salePrice, taxInclusive, taxRate, foodType, kitchenStation } = parsed.data;
    const basePrice =
      taxInclusive && taxRate > 0 ? round2(salePrice / (1 + taxRate / 100)) : round2(salePrice);

    // Ensure at least one category exists ("Quick Items")
    let category = await prisma.menuCategory.findFirst({
      where: { businessProfileId: ctx.activeProfileId },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });

    if (!category) {
      category = await prisma.menuCategory.create({
        data: {
          businessProfileId: ctx.activeProfileId,
          name: "Quick Items",
          color: "#4f28c9",
        },
      });
    }

    const item = await prisma.menuItem.create({
      data: {
        businessProfileId: ctx.activeProfileId,
        categoryId: category.id,
        name,
        foodType,
        price: basePrice,
        taxRate,
        kitchenStation,
        inStock: true,
      },
      include: { category: { select: { id: true, name: true, color: true } } },
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    console.error("POST /api/restaurant/menu/quick error:", error);
    return NextResponse.json({ error: "Failed to add item" }, { status: 500 });
  }
}
