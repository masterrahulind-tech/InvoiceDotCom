import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getBestSellerMap } from "@/lib/restaurant-bestseller";

const feedbackSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional(),
  customerName: z.string().trim().max(100).optional(),
  customerPhone: z.string().trim().max(25).optional(),
  redirectedToGoogle: z.boolean().optional().default(false),
});

export async function GET(
  req: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    const { searchParams } = new URL(req.url);
    const loyaltyPhone = (searchParams.get("phone") || "").trim();

    const card = await prisma.nfcCard.findFirst({
      where: { token, active: true },
      include: {
        table: { select: { label: true } },
        businessProfile: {
          select: {
            id: true,
            businessName: true,
            address: true,
            upiId: true,
            restaurantSettings: {
              select: {
                googleReviewUrl: true,
                loyaltyEnabled: true,
                pointValueInr: true,
                pointsPer100: true,
                nfcMenuEnabled: true,
              },
            },
          },
        },
      },
    });

    if (!card) {
      return NextResponse.json({ error: "Card not found or inactive" }, { status: 404 });
    }

    // Increment scan counter only on initial page load (not loyalty lookup)
    if (!loyaltyPhone) {
      await prisma.nfcCard.update({
        where: { id: card.id },
        data: { scansCount: { increment: 1 }, lastScannedAt: new Date() },
      });
    }

    if (loyaltyPhone) {
      const acct = await prisma.loyaltyAccount.findUnique({
        where: {
          businessProfileId_phone: {
            businessProfileId: card.businessProfileId,
            phone: loyaltyPhone,
          },
        },
        select: { name: true, pointsBalance: true, visitCount: true },
      });
      return NextResponse.json({
        account: acct || { name: null, pointsBalance: 0, visitCount: 0 },
        pointValueInr: card.businessProfile.restaurantSettings?.pointValueInr ?? 1,
      });
    }

    const [categoriesRaw, bestSellerMap] = await Promise.all([
      prisma.menuCategory.findMany({
        where: { businessProfileId: card.businessProfileId, active: true },
        include: {
          items: {
            where: { inStock: true },
            select: {
              id: true,
              name: true,
              description: true,
              foodType: true,
              imageUrl: true,
              price: true,
            },
            orderBy: { name: "asc" },
          },
        },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      }),
      getBestSellerMap(card.businessProfileId),
    ]);

    const enrichedCategories = categoriesRaw.map((cat) => ({
      ...cat,
      items: cat.items.map((item) => {
        const bs = bestSellerMap.get(item.id);
        return {
          ...item,
          isBestSeller: bs?.isBestSeller ?? false,
          bestSellerRank: bs?.bestSellerRank ?? null,
          totalOrderedQty: bs?.totalOrderedQty ?? 0,
        };
      }),
    }));

    const bestSellerItems = enrichedCategories
      .flatMap((c) => c.items)
      .filter((i) => i.isBestSeller)
      .sort((a, b) => (a.bestSellerRank ?? 999) - (b.bestSellerRank ?? 999));

    const categories =
      bestSellerItems.length > 0
        ? [
            { id: "__BEST_SELLERS__", name: "★ Best Sellers", items: bestSellerItems },
            ...enrichedCategories,
          ]
        : enrichedCategories;

    return NextResponse.json({
      card: {
        label: card.label,
        targetType: card.targetType,
        tableLabel: card.table?.label || null,
      },
      business: {
        name: card.businessProfile.businessName,
        address: card.businessProfile.address,
        upiId: card.businessProfile.upiId,
        googleReviewUrl: card.businessProfile.restaurantSettings?.googleReviewUrl || "",
        loyaltyEnabled: card.businessProfile.restaurantSettings?.loyaltyEnabled ?? true,
        pointsPer100: card.businessProfile.restaurantSettings?.pointsPer100 ?? 5,
        pointValueInr: card.businessProfile.restaurantSettings?.pointValueInr ?? 1,
      },
      categories: categories.filter((c) => c.items.length > 0),
    });
  } catch (error) {
    console.error("GET /api/tap/[token] error:", error);
    return NextResponse.json({ error: "Failed to load tap experience" }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    const card = await prisma.nfcCard.findFirst({
      where: { token, active: true },
      select: { id: true, businessProfileId: true },
    });
    if (!card) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = feedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid feedback" }, { status: 400 });
    }

    const feedback = await prisma.customerFeedback.create({
      data: {
        businessProfileId: card.businessProfileId,
        rating: parsed.data.rating,
        comment: parsed.data.comment || null,
        customerName: parsed.data.customerName || null,
        customerPhone: parsed.data.customerPhone || null,
        source: "NFC",
        redirectedToGoogle: parsed.data.redirectedToGoogle,
      },
    });

    return NextResponse.json({ success: true, id: feedback.id }, { status: 201 });
  } catch (error) {
    console.error("POST /api/tap/[token] error:", error);
    return NextResponse.json({ error: "Failed to submit feedback" }, { status: 500 });
  }
}
