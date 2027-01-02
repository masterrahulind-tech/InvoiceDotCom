import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";
import { planMatchesCategory } from "@/lib/entitlements";

export async function POST(req: NextRequest) {
  const ctx = await getActiveBusinessContext();

  try {
    const body = await req.json();
    const code = typeof body?.code === "string" ? body.code.trim().toUpperCase() : "";
    const planId = typeof body?.planId === "string" ? body.planId : "";
    const requestedVertical =
      typeof body?.vertical === "string" ? body.vertical.trim() : "";
    if (!ctx && !requestedVertical) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!code) {
      return NextResponse.json({ error: "Enter a coupon code" }, { status: 400 });
    }

    const [coupon, profile] = await Promise.all([
      prisma.promoCoupon.findUnique({ where: { code } }),
      ctx?.activeProfileId
        ? prisma.businessProfile.findUnique({
            where: { id: ctx.activeProfileId },
            select: { vertical: true },
          })
        : Promise.resolve(null),
    ]);

    const effectiveVertical = profile?.vertical || requestedVertical || "other";

    if (!coupon || !coupon.active) {
      return NextResponse.json({ error: "Invalid or inactive coupon code" }, { status: 404 });
    }
    if (coupon.expiresAt && coupon.expiresAt < new Date()) {
      return NextResponse.json({ error: "This coupon has expired" }, { status: 400 });
    }
    if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) {
      return NextResponse.json({ error: "Coupon usage limit reached" }, { status: 400 });
    }

    if (
      coupon.targetCategories &&
      coupon.targetCategories !== "ALL" &&
      !planMatchesCategory(coupon.targetCategories, effectiveVertical)
    ) {
      return NextResponse.json(
        { error: "This coupon is not valid for your business category" },
        { status: 400 }
      );
    }

    if (planId && coupon.targetPlanIds && coupon.targetPlanIds !== "ALL") {
      const allowedPlans = coupon.targetPlanIds.split(",").map((s) => s.trim());
      if (!allowedPlans.includes(planId)) {
        return NextResponse.json(
          { error: "This coupon does not apply to the selected subscription plan" },
          { status: 400 }
        );
      }
    }

    return NextResponse.json({
      coupon: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        targetCategories: coupon.targetCategories || "ALL",
        targetPlanIds: coupon.targetPlanIds || "ALL",
      },
    });
  } catch (error) {
    console.error("POST /api/plans/coupon error:", error);
    return NextResponse.json({ error: "Failed to validate coupon" }, { status: 500 });
  }
}
