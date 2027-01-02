import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/admin-auth";
import { cacheDel } from "@/lib/redis";

const createPlanSchema = z.object({
  name: z.string().trim().min(2, "Plan name must be at least 2 characters").max(60),
  priceMonthly: z.number().finite().min(0, "Monthly price must be 0 or greater"),
  priceYearly: z.number().finite().min(0, "Yearly price must be 0 or greater"),
  features: z.array(z.string().trim().min(1)).max(25),
  serviceKeys: z.array(z.string().trim().min(1)).max(30).default([]),
  businessCategory: z.string().trim().min(1).max(300).default("ALL"),
  subscriptionType: z.string().trim().min(1).max(40).default("CORE"),
  durationDays: z.number().int().min(1).max(3650).default(30),
  invoiceLimitMonthly: z.number().int().min(0).default(0),
  invoiceLimitYearly: z.number().int().min(0).default(0),
  maxUsers: z.number().int().min(0).default(1),
  maxUpiMethods: z.number().int().min(0).default(1),
  active: z.boolean().default(true),
});

export async function GET() {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const plans = await prisma.subscriptionPlan.findMany({
    include: {
      _count: { select: { subscriptions: true } },
    },
    orderBy: { priceMonthly: "asc" },
  });

  return NextResponse.json({ plans });
}

export async function POST(request: NextRequest) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = createPlanSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid plan details", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const plan = await prisma.subscriptionPlan.create({
      data: {
        name: parsed.data.name,
        priceMonthly: parsed.data.priceMonthly,
        priceYearly: parsed.data.priceYearly,
        features: JSON.stringify(parsed.data.features),
        serviceKeys: JSON.stringify(parsed.data.serviceKeys),
        businessCategory: parsed.data.businessCategory,
        subscriptionType: parsed.data.subscriptionType,
        durationDays: parsed.data.durationDays,
        invoiceLimitMonthly: parsed.data.invoiceLimitMonthly,
        invoiceLimitYearly: parsed.data.invoiceLimitYearly,
        maxUsers: parsed.data.maxUsers,
        maxUpiMethods: parsed.data.maxUpiMethods,
        active: parsed.data.active,
      },
      include: {
        _count: { select: { subscriptions: true } },
      },
    });

    await cacheDel("plans:active:v1");
    return NextResponse.json({ plan }, { status: 201 });
  } catch (error) {
    console.error("Admin create plan error:", error);
    return NextResponse.json({ error: "Failed to create plan" }, { status: 500 });
  }
}
