import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/admin-auth";

const createCouponSchema = z.object({
  code: z.string().trim().min(3).max(32),
  discountType: z.enum(["PERCENT", "FLAT"]).default("PERCENT"),
  discountValue: z.number().finite().positive(),
  targetCategories: z.string().trim().min(1).max(300).default("ALL"),
  targetPlanIds: z.string().trim().min(1).max(1000).default("ALL"),
  maxUses: z.number().int().min(0).default(0),
  expiresAt: z.string().optional().nullable(),
  active: z.boolean().default(true),
});

const patchCouponSchema = z.object({
  id: z.string().min(1),
  active: z.boolean().optional(),
  code: z.string().trim().min(3).max(32).optional(),
  discountType: z.enum(["PERCENT", "FLAT"]).optional(),
  discountValue: z.number().finite().positive().optional(),
  targetCategories: z.string().trim().min(1).max(300).optional(),
  targetPlanIds: z.string().trim().min(1).max(1000).optional(),
  maxUses: z.number().int().min(0).optional(),
  expiresAt: z.string().optional().nullable(),
});

export async function GET() {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const [coupons, plans] = await Promise.all([
    prisma.promoCoupon.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.subscriptionPlan.findMany({
      where: { active: true },
      select: {
        id: true,
        name: true,
        businessCategory: true,
        priceMonthly: true,
        durationDays: true,
      },
      orderBy: { priceMonthly: "asc" },
    }),
  ]);

  return NextResponse.json({ coupons, plans });
}

export async function POST(req: NextRequest) {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await req.json();
    const parsed = createCouponSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid coupon details" },
        { status: 400 }
      );
    }

    const code = parsed.data.code.toUpperCase().replace(/\s+/g, "");
    if (parsed.data.discountType === "PERCENT" && parsed.data.discountValue > 100) {
      return NextResponse.json({ error: "Percentage discount cannot exceed 100%" }, { status: 400 });
    }

    const coupon = await prisma.promoCoupon.create({
      data: {
        code,
        discountType: parsed.data.discountType,
        discountValue: parsed.data.discountValue,
        targetCategories: parsed.data.targetCategories || "ALL",
        targetPlanIds: parsed.data.targetPlanIds || "ALL",
        maxUses: parsed.data.maxUses,
        expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
        active: parsed.data.active,
      },
    });

    return NextResponse.json({ coupon }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/coupons error:", error);
    return NextResponse.json({ error: "Failed to create coupon (code may already exist)" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await req.json();
    const parsed = patchCouponSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 });

    const { id, code, discountType, discountValue, targetCategories, targetPlanIds, maxUses, expiresAt, active } =
      parsed.data;

    if (discountType === "PERCENT" && typeof discountValue === "number" && discountValue > 100) {
      return NextResponse.json({ error: "Percentage discount cannot exceed 100%" }, { status: 400 });
    }

    const updateData: Record<string, unknown> = {};
    if (typeof active === "boolean") updateData.active = active;
    if (code !== undefined) updateData.code = code.toUpperCase().replace(/\s+/g, "");
    if (discountType !== undefined) updateData.discountType = discountType;
    if (discountValue !== undefined) updateData.discountValue = discountValue;
    if (targetCategories !== undefined) updateData.targetCategories = targetCategories || "ALL";
    if (targetPlanIds !== undefined) updateData.targetPlanIds = targetPlanIds || "ALL";
    if (maxUses !== undefined) updateData.maxUses = maxUses;
    if (expiresAt !== undefined) updateData.expiresAt = expiresAt ? new Date(expiresAt) : null;

    const coupon = await prisma.promoCoupon.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ coupon });
  } catch (error) {
    console.error("PATCH /api/admin/coupons error:", error);
    return NextResponse.json({ error: "Failed to update coupon" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  await prisma.promoCoupon.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
