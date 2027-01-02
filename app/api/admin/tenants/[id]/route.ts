import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/admin-auth";
import { recordTelemetry } from "@/lib/telemetry";

const updateTenantSchema = z.object({
  isVerified: z.boolean().optional(),
  vertical: z.string().trim().min(1).max(40).optional(),
  subscription: z
    .object({
      planId: z.string().nullable(),
      status: z
        .enum(["active", "trialing", "past_due", "cancelled"])
        .default("active"),
      periodDays: z.number().int().min(1).max(3650).optional(),
      cancelAtPeriodEnd: z.boolean().optional(),
      customServices: z.array(z.string().trim().min(1)).max(30).optional(),
      restrictedServices: z.array(z.string().trim().min(1)).max(30).optional(),
      customInvoiceLimitMonthly: z.number().int().min(0).nullable().optional(),
      customInvoiceLimitYearly: z.number().int().min(0).nullable().optional(),
      customMaxUsers: z.number().int().min(0).nullable().optional(),
      customMaxUpiMethods: z.number().int().min(0).nullable().optional(),
    })
    .optional(),
});

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const tenant = await prisma.businessProfile.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true, systemRole: true, createdAt: true } },
      subscription: { include: { plan: true } },
      _count: { select: { invoices: true, clients: true, items: true, branches: true } },
    },
  });

  if (!tenant) {
    return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
  }

  const [telemetry, subscriptionHistory, payments] = await Promise.all([
    prisma.clientTelemetry.findMany({
      where: {
        OR: [
          { businessProfileId: id },
          { userId: tenant.userId, eventType: { not: "SUBSCRIPTION" } },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.clientTelemetry.findMany({
      where: {
        businessProfileId: id,
        eventType: "SUBSCRIPTION",
      },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.payment.findMany({
      where: { invoice: { businessProfileId: id } },
      orderBy: { paidAt: "desc" },
      take: 15,
      select: {
        id: true,
        amount: true,
        mode: true,
        transactionRef: true,
        paidAt: true,
      },
    }),
  ]);

  return NextResponse.json({ tenant, telemetry, subscriptionHistory, payments });
}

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
    const parsed = updateTenantSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const existing = await prisma.businessProfile.findUnique({
      where: { id },
      include: { subscription: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
    }

    const { isVerified, vertical, subscription } = parsed.data;

    await prisma.$transaction(async (tx) => {
      if (typeof isVerified === "boolean" || vertical) {
        await tx.businessProfile.update({
          where: { id },
          data: {
            ...(typeof isVerified === "boolean" ? { isVerified } : {}),
            ...(vertical ? { vertical } : {}),
          },
        });
      }

      if (subscription) {
        if (!subscription.planId) {
          if (existing.subscription) {
            await tx.tenantSubscription.delete({
              where: { businessProfileId: id },
            });
          }
        } else {
          const plan = await tx.subscriptionPlan.findUnique({
            where: { id: subscription.planId },
          });
          if (!plan) {
            throw new Error("PLAN_NOT_FOUND");
          }

          const currentPeriodEnd = subscription.periodDays
            ? new Date(Date.now() + subscription.periodDays * 24 * 60 * 60 * 1000)
            : existing.subscription?.currentPeriodEnd ??
              new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

          const customJson =
            subscription.customServices !== undefined
              ? JSON.stringify(subscription.customServices)
              : existing.subscription?.customServices ?? null;
          const restrictedJson =
            subscription.restrictedServices !== undefined
              ? JSON.stringify(subscription.restrictedServices)
              : existing.subscription?.restrictedServices ?? null;

          const customMonthLimit =
            subscription.customInvoiceLimitMonthly !== undefined
              ? subscription.customInvoiceLimitMonthly
              : existing.subscription?.customInvoiceLimitMonthly ?? null;
          const customYearLimit =
            subscription.customInvoiceLimitYearly !== undefined
              ? subscription.customInvoiceLimitYearly
              : existing.subscription?.customInvoiceLimitYearly ?? null;
          const customUserLimit =
            subscription.customMaxUsers !== undefined
              ? subscription.customMaxUsers
              : existing.subscription?.customMaxUsers ?? null;
          const customUpiLimit =
            subscription.customMaxUpiMethods !== undefined
              ? subscription.customMaxUpiMethods
              : existing.subscription?.customMaxUpiMethods ?? null;

          await tx.tenantSubscription.upsert({
            where: { businessProfileId: id },
            update: {
              planId: subscription.planId,
              status: subscription.status,
              currentPeriodEnd,
              cancelAtPeriodEnd: subscription.cancelAtPeriodEnd ?? false,
              customServices: customJson,
              restrictedServices: restrictedJson,
              customInvoiceLimitMonthly: customMonthLimit,
              customInvoiceLimitYearly: customYearLimit,
              customMaxUsers: customUserLimit,
              customMaxUpiMethods: customUpiLimit,
            },
            create: {
              businessProfileId: id,
              planId: subscription.planId,
              status: subscription.status,
              currentPeriodEnd,
              cancelAtPeriodEnd: subscription.cancelAtPeriodEnd ?? false,
              customServices: customJson,
              restrictedServices: restrictedJson,
              customInvoiceLimitMonthly: customMonthLimit,
              customInvoiceLimitYearly: customYearLimit,
              customMaxUsers: customUserLimit,
              customMaxUpiMethods: customUpiLimit,
            },
          });
        }
      }
    });

    const updated = await prisma.businessProfile.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        subscription: { include: { plan: true } },
        _count: { select: { invoices: true, clients: true, items: true, branches: true, members: true } },
      },
    });

    if (parsed.data.subscription && updated) {
      await recordTelemetry({
        userId: updated.userId,
        businessProfileId: updated.id,
        eventType: "SUBSCRIPTION",
        request,
        amount: updated.subscription?.plan?.priceMonthly ?? 0,
        metadata: {
          action: "admin_assigned",
          planId: updated.subscription?.planId ?? null,
          planName: updated.subscription?.plan?.name ?? "Free Trial",
          status: updated.subscription?.status ?? "free",
          periodDays: parsed.data.subscription.periodDays ?? 30,
          updatedBy: admin.name,
        },
      });
    }

    return NextResponse.json({ tenant: updated });
  } catch (error) {
    if (error instanceof Error && error.message === "PLAN_NOT_FOUND") {
      return NextResponse.json({ error: "Selected subscription plan not found" }, { status: 404 });
    }
    console.error("Admin update tenant error:", error);
    return NextResponse.json({ error: "Failed to update tenant" }, { status: 500 });
  }
}
