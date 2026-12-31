import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";

const adjustSchema = z.object({
  phone: z.string().trim().min(7).max(20),
  name: z.string().trim().max(120).optional(),
  pointsDelta: z.coerce.number().finite().min(-10000).max(10000),
});

export async function GET(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const phone = (searchParams.get("phone") || "").trim();

    const settings = await prisma.restaurantSettings.findUnique({
      where: { businessProfileId: ctx.activeProfileId },
    });

    const now = new Date();
    const activeCoupons = await prisma.restaurantCoupon.findMany({
      where: {
        businessProfileId: ctx.activeProfileId,
        active: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      orderBy: { createdAt: "desc" },
    });

    if (phone) {
      const account = await prisma.loyaltyAccount.findUnique({
        where: {
          businessProfileId_phone: {
            businessProfileId: ctx.activeProfileId,
            phone,
          },
        },
      });
      const isRegular = Boolean(account && account.visitCount >= 1);
      return NextResponse.json({
        account,
        settings,
        isRegular,
        coupons: activeCoupons.filter((c) => !c.regularOnly || isRegular),
      });
    }

    const accounts = await prisma.loyaltyAccount.findMany({
      where: { businessProfileId: ctx.activeProfileId },
      orderBy: { pointsBalance: "desc" },
      take: 100,
    });

    const totalPointsOutstanding = accounts.reduce((s, a) => s + a.pointsBalance, 0);
    const totalLoyaltySpend = accounts.reduce((s, a) => s + a.totalSpent, 0);

    return NextResponse.json({
      accounts,
      settings,
      coupons: activeCoupons,
      summary: {
        membersCount: accounts.length,
        totalPointsOutstanding,
        totalLoyaltySpend,
      },
    });
  } catch (error) {
    console.error("GET /api/restaurant/loyalty error:", error);
    return NextResponse.json({ error: "Failed to load loyalty data" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = adjustSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid loyalty adjustment" }, { status: 400 });
    }

    const { phone, name, pointsDelta } = parsed.data;
    const existing = await prisma.loyaltyAccount.findUnique({
      where: {
        businessProfileId_phone: {
          businessProfileId: ctx.activeProfileId,
          phone,
        },
      },
    });

    const nextBalance = Math.max(0, (existing?.pointsBalance ?? 0) + pointsDelta);

    const account = await prisma.loyaltyAccount.upsert({
      where: {
        businessProfileId_phone: {
          businessProfileId: ctx.activeProfileId,
          phone,
        },
      },
      update: {
        pointsBalance: nextBalance,
        ...(name ? { name } : {}),
      },
      create: {
        businessProfileId: ctx.activeProfileId,
        phone,
        name: name || "Guest",
        pointsBalance: nextBalance,
        lastVisitAt: new Date(),
      },
    });

    return NextResponse.json({ account });
  } catch (error) {
    console.error("POST /api/restaurant/loyalty error:", error);
    return NextResponse.json({ error: "Failed to update loyalty points" }, { status: 500 });
  }
}
