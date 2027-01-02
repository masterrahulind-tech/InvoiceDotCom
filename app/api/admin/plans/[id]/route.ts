import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/admin-auth";
import { cacheDel } from "@/lib/redis";

const updatePlanSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  priceMonthly: z.number().finite().min(0).optional(),
  priceYearly: z.number().finite().min(0).optional(),
  features: z.array(z.string().trim().min(1)).max(25).optional(),
  serviceKeys: z.array(z.string().trim().min(1)).max(30).optional(),
  businessCategory: z.string().trim().min(1).max(300).optional(),
  subscriptionType: z.string().trim().min(1).max(40).optional(),
  durationDays: z.number().int().min(1).max(3650).optional(),
  invoiceLimitMonthly: z.number().int().min(0).optional(),
  invoiceLimitYearly: z.number().int().min(0).optional(),
  maxUsers: z.number().int().min(0).optional(),
  maxUpiMethods: z.number().int().min(0).optional(),
  active: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const parsed = updatePlanSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid plan update payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const existing = await prisma.subscriptionPlan.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Plan not found" }, { status: 404 });
    }

    const data: {
      name?: string;
      priceMonthly?: number;
      priceYearly?: number;
      features?: string;
      serviceKeys?: string;
      businessCategory?: string;
      subscriptionType?: string;
      durationDays?: number;
      invoiceLimitMonthly?: number;
      invoiceLimitYearly?: number;
      maxUsers?: number;
      maxUpiMethods?: number;
      active?: boolean;
    } = {};

    if (parsed.data.name !== undefined) data.name = parsed.data.name;
    if (parsed.data.priceMonthly !== undefined) data.priceMonthly = parsed.data.priceMonthly;
    if (parsed.data.priceYearly !== undefined) data.priceYearly = parsed.data.priceYearly;
    if (parsed.data.features !== undefined) data.features = JSON.stringify(parsed.data.features);
    if (parsed.data.serviceKeys !== undefined) data.serviceKeys = JSON.stringify(parsed.data.serviceKeys);
    if (parsed.data.businessCategory !== undefined) data.businessCategory = parsed.data.businessCategory;
    if (parsed.data.subscriptionType !== undefined) data.subscriptionType = parsed.data.subscriptionType;
    if (parsed.data.durationDays !== undefined) data.durationDays = parsed.data.durationDays;
    if (parsed.data.invoiceLimitMonthly !== undefined) data.invoiceLimitMonthly = parsed.data.invoiceLimitMonthly;
    if (parsed.data.invoiceLimitYearly !== undefined) data.invoiceLimitYearly = parsed.data.invoiceLimitYearly;
    if (parsed.data.maxUsers !== undefined) data.maxUsers = parsed.data.maxUsers;
    if (parsed.data.maxUpiMethods !== undefined) data.maxUpiMethods = parsed.data.maxUpiMethods;
    if (parsed.data.active !== undefined) data.active = parsed.data.active;

    const plan = await prisma.subscriptionPlan.update({
      where: { id },
      data,
      include: {
        _count: { select: { subscriptions: true } },
      },
    });

    await cacheDel("plans:active:v1");
    return NextResponse.json({ plan });
  } catch (error) {
    console.error("Admin update plan error:", error);
    return NextResponse.json({ error: "Failed to update plan" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const existing = await prisma.subscriptionPlan.findUnique({
      where: { id },
      include: { _count: { select: { subscriptions: true } } },
    });

    if (!existing) {
      return NextResponse.json({ error: "Plan not found" }, { status: 404 });
    }

    if (existing._count.subscriptions > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete a plan with ${existing._count.subscriptions} active subscriber(s). Archive it instead.`,
        },
        { status: 409 }
      );
    }

    await prisma.subscriptionPlan.delete({ where: { id } });
    await cacheDel("plans:active:v1");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin delete plan error:", error);
    return NextResponse.json({ error: "Failed to delete plan" }, { status: 500 });
  }
}
