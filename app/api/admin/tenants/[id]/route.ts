import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/admin-auth";

const updateTenantSchema = z.object({
  isVerified: z.boolean().optional(),
  subscription: z
    .object({
      planId: z.string().nullable(),
      status: z
        .enum(["active", "trialing", "past_due", "cancelled"])
        .default("active"),
      periodDays: z.number().int().min(1).max(3650).optional(),
      cancelAtPeriodEnd: z.boolean().optional(),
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

  return NextResponse.json({ tenant });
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

    const { isVerified, subscription } = parsed.data;

    await prisma.$transaction(async (tx) => {
      if (typeof isVerified === "boolean") {
        await tx.businessProfile.update({
          where: { id },
          data: { isVerified },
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

          await tx.tenantSubscription.upsert({
            where: { businessProfileId: id },
            update: {
              planId: subscription.planId,
              status: subscription.status,
              currentPeriodEnd,
              cancelAtPeriodEnd: subscription.cancelAtPeriodEnd ?? false,
            },
            create: {
              businessProfileId: id,
              planId: subscription.planId,
              status: subscription.status,
              currentPeriodEnd,
              cancelAtPeriodEnd: subscription.cancelAtPeriodEnd ?? false,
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
        _count: { select: { invoices: true, clients: true, items: true, branches: true } },
      },
    });

    return NextResponse.json({ tenant: updated });
  } catch (error) {
    if (error instanceof Error && error.message === "PLAN_NOT_FOUND") {
      return NextResponse.json({ error: "Selected subscription plan not found" }, { status: 404 });
    }
    console.error("Admin update tenant error:", error);
    return NextResponse.json({ error: "Failed to update tenant" }, { status: 500 });
  }
}
