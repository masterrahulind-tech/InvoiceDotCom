import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext, hasActiveRole } from "@/lib/auth";

const createCouponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Code must be at least 2 characters")
    .max(24)
    .regex(/^[A-Za-z0-9_-]+$/, "Use letters, numbers, - or _"),
  title: z.string().trim().min(2).max(100),
  discountType: z.enum(["PERCENT", "FLAT"]).default("PERCENT"),
  discountValue: z.coerce.number().finite().positive(),
  minOrderAmount: z.coerce.number().finite().min(0).optional().default(0),
  maxDiscountInr: z.coerce.number().finite().positive().optional().nullable(),
  regularOnly: z.boolean().optional().default(false),
  autoApply: z.boolean().optional().default(false),
  usageLimit: z.coerce.number().int().positive().optional().nullable(),
  expiresAt: z.string().optional().nullable(),
});

const patchCouponSchema = z.object({
  id: z.string().min(1),
  active: z.boolean().optional(),
  autoApply: z.boolean().optional(),
  regularOnly: z.boolean().optional(),
});

export async function GET() {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const coupons = await prisma.restaurantCoupon.findMany({
      where: { businessProfileId: ctx.activeProfileId },
      orderBy: [{ active: "desc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({ coupons });
  } catch (error) {
    console.error("GET /api/restaurant/coupons error:", error);
    return NextResponse.json({ error: "Failed to load coupons" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasActiveRole(ctx, ["OWNER", "MANAGER"])) {
      return NextResponse.json(
        { error: "Only owners or managers can create coupons" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = createCouponSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid coupon details", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.discountType === "PERCENT" && d.discountValue > 100) {
      return NextResponse.json({ error: "Percentage discount cannot exceed 100%" }, { status: 400 });
    }

    const code = d.code.toUpperCase();
    const duplicate = await prisma.restaurantCoupon.findUnique({
      where: { businessProfileId_code: { businessProfileId: ctx.activeProfileId, code } },
      select: { id: true },
    });
    if (duplicate) {
      return NextResponse.json({ error: `Coupon code "${code}" already exists` }, { status: 409 });
    }

    const coupon = await prisma.restaurantCoupon.create({
      data: {
        businessProfileId: ctx.activeProfileId,
        code,
        title: d.title,
        discountType: d.discountType,
        discountValue: d.discountValue,
        minOrderAmount: d.minOrderAmount,
        maxDiscountInr: d.maxDiscountInr ?? null,
        regularOnly: d.regularOnly,
        autoApply: d.autoApply,
        usageLimit: d.usageLimit ?? null,
        expiresAt: d.expiresAt ? new Date(d.expiresAt) : null,
      },
    });

    return NextResponse.json({ coupon }, { status: 201 });
  } catch (error) {
    console.error("POST /api/restaurant/coupons error:", error);
    return NextResponse.json({ error: "Failed to create coupon" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasActiveRole(ctx, ["OWNER", "MANAGER"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = patchCouponSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 });

    const existing = await prisma.restaurantCoupon.findFirst({
      where: { id: parsed.data.id, businessProfileId: ctx.activeProfileId },
    });
    if (!existing) return NextResponse.json({ error: "Coupon not found" }, { status: 404 });

    const coupon = await prisma.restaurantCoupon.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.active !== undefined ? { active: parsed.data.active } : {}),
        ...(parsed.data.autoApply !== undefined ? { autoApply: parsed.data.autoApply } : {}),
        ...(parsed.data.regularOnly !== undefined ? { regularOnly: parsed.data.regularOnly } : {}),
      },
    });

    return NextResponse.json({ coupon });
  } catch (error) {
    console.error("PATCH /api/restaurant/coupons error:", error);
    return NextResponse.json({ error: "Failed to update coupon" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasActiveRole(ctx, ["OWNER", "MANAGER"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    await prisma.restaurantCoupon.deleteMany({
      where: { id, businessProfileId: ctx.activeProfileId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/restaurant/coupons error:", error);
    return NextResponse.json({ error: "Failed to delete coupon" }, { status: 500 });
  }
}
