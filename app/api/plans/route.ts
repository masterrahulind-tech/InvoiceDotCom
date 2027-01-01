import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";
import { parseJsonKeyList } from "@/lib/entitlements";
import { recordTelemetry } from "@/lib/telemetry";

export async function GET() {
  try {
    const ctx = await getActiveBusinessContext();
    const plansRaw = await prisma.subscriptionPlan.findMany({
      where: { active: true },
      orderBy: { priceMonthly: "asc" },
    });

    let businessVertical = "other";
    if (ctx?.activeProfileId) {
      const prof = await prisma.businessProfile.findUnique({
        where: { id: ctx.activeProfileId },
        select: { vertical: true },
      });
      businessVertical = prof?.vertical || "other";
    }

    const plans = plansRaw.map((p) => ({
      id: p.id,
      name: p.name,
      priceMonthly: p.priceMonthly,
      priceYearly: p.priceYearly,
      features: parseJsonKeyList(p.features, []),
      serviceKeys: parseJsonKeyList(p.serviceKeys, []),
      businessCategory: p.businessCategory || "ALL",
      invoiceLimitMonthly: p.invoiceLimitMonthly,
      invoiceLimitYearly: p.invoiceLimitYearly,
      maxUsers: p.maxUsers,
    }));

    return NextResponse.json({ plans, businessVertical });
  } catch (error) {
    console.error("GET /api/plans error:", error);
    return NextResponse.json({ error: "Failed to load plans" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await request.json();
    const planId = typeof body?.planId === "string" ? body.planId : "";
    const billingCycle = body?.billingCycle === "yearly" ? "yearly" : "monthly";

    const plan = await prisma.subscriptionPlan.findUnique({
      where: { id: planId },
      select: { id: true, name: true, priceMonthly: true, priceYearly: true },
    });
    if (!plan) {
      return NextResponse.json({ error: "Plan not found" }, { status: 404 });
    }

    await recordTelemetry({
      userId: ctx.user.id,
      businessProfileId: ctx.activeProfileId,
      eventType: "SUBSCRIPTION",
      request,
      amount: billingCycle === "yearly" ? plan.priceYearly : plan.priceMonthly,
      metadata: { action: "upgrade_request", planId: plan.id, planName: plan.name, billingCycle },
    });

    return NextResponse.json({
      success: true,
      message: `Upgrade request for ${plan.name} (${billingCycle}) received! Our team / Super Admin will activate it shortly.`,
    });
  } catch (error) {
    console.error("POST /api/plans error:", error);
    return NextResponse.json({ error: "Failed to submit upgrade request" }, { status: 500 });
  }
}
