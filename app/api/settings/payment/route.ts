import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";
import { resolveTenantQuotas } from "@/lib/entitlements";

const createMethodSchema = z.object({
  type: z.enum(["UPI", "BANK_ACCOUNT", "CARD_TERMINAL", "PAYMENT_LINK", "CASH_COUNTER"]),
  value: z.string().trim().min(2).max(300),
  isDefault: z.boolean().default(false),
});

const patchSchema = z.object({
  action: z.enum(["save_upi", "set_default", "update_method"]).default("set_default"),
  upiId: z.string().trim().max(120).optional().nullable(),
  id: z.string().optional(),
  value: z.string().trim().min(2).max(300).optional(),
  isDefault: z.boolean().optional(),
});

export async function GET() {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const [profile, paymentMethods] = await Promise.all([
      prisma.businessProfile.findUnique({
        where: { id: ctx.activeProfileId },
        select: { id: true, businessName: true, upiId: true },
      }),
      prisma.paymentMethod.findMany({
        where: { businessProfileId: ctx.activeProfileId },
        orderBy: [{ isDefault: "desc" }, { id: "asc" }],
      }),
    ]);

    return NextResponse.json({
      businessName: profile?.businessName || "My Business",
      upiId: profile?.upiId || "",
      paymentMethods,
    });
  } catch (error) {
    console.error("GET /api/settings/payment error:", error);
    return NextResponse.json({ error: "Failed to load payment settings" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = createMethodSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payment method details" }, { status: 400 });
    }

    // Enforce maxUpiMethods / payment method quota per subscription plan or custom override
    const [sub, existingCount] = await Promise.all([
      prisma.tenantSubscription.findUnique({
        where: { businessProfileId: ctx.activeProfileId },
        include: { plan: true },
      }),
      prisma.paymentMethod.count({ where: { businessProfileId: ctx.activeProfileId } }),
    ]);

    const quotas = resolveTenantQuotas({
      planMaxUpiMethods: sub?.plan?.maxUpiMethods,
      customMaxUpiMethods: sub?.customMaxUpiMethods,
    });
    if (quotas.maxUpiMethods > 0 && existingCount >= quotas.maxUpiMethods) {
      return NextResponse.json(
        {
          error: `Payment method limit (${quotas.maxUpiMethods}) reached on your ${sub?.plan?.name || "current"} plan. Upgrade or contact Super Admin.`,
          code: "PAYMENT_METHOD_QUOTA_EXCEEDED",
        },
        { status: 403 }
      );
    }

    const method = await prisma.$transaction(async (tx) => {
      if (parsed.data.isDefault) {
        await tx.paymentMethod.updateMany({
          where: { businessProfileId: ctx.activeProfileId },
          data: { isDefault: false },
        });
        if (parsed.data.type === "UPI") {
          await tx.businessProfile.update({
            where: { id: ctx.activeProfileId },
            data: { upiId: parsed.data.value },
          });
        }
      }

      return tx.paymentMethod.create({
        data: {
          businessProfileId: ctx.activeProfileId,
          type: parsed.data.type,
          value: parsed.data.value,
          isDefault: parsed.data.isDefault,
        },
      });
    });

    return NextResponse.json({ method }, { status: 201 });
  } catch (error) {
    console.error("POST /api/settings/payment error:", error);
    return NextResponse.json({ error: "Failed to add payment method" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payment update" }, { status: 400 });
    }

    if (parsed.data.action === "save_upi") {
      const cleanUpi = parsed.data.upiId?.trim() || null;
      await prisma.businessProfile.update({
        where: { id: ctx.activeProfileId },
        data: { upiId: cleanUpi },
      });
      return NextResponse.json({ success: true, upiId: cleanUpi || "" });
    }

    if (!parsed.data.id) {
      return NextResponse.json({ error: "Payment method ID required" }, { status: 400 });
    }

    const existing = await prisma.paymentMethod.findFirst({
      where: { id: parsed.data.id, businessProfileId: ctx.activeProfileId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Payment method not found" }, { status: 404 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (parsed.data.isDefault) {
        await tx.paymentMethod.updateMany({
          where: { businessProfileId: ctx.activeProfileId },
          data: { isDefault: false },
        });
        if (existing.type === "UPI") {
          await tx.businessProfile.update({
            where: { id: ctx.activeProfileId },
            data: { upiId: parsed.data.value || existing.value },
          });
        }
      }

      return tx.paymentMethod.update({
        where: { id: existing.id },
        data: {
          ...(parsed.data.value !== undefined ? { value: parsed.data.value } : {}),
          ...(parsed.data.isDefault !== undefined ? { isDefault: parsed.data.isDefault } : {}),
        },
      });
    });

    return NextResponse.json({ method: updated });
  } catch (error) {
    console.error("PATCH /api/settings/payment error:", error);
    return NextResponse.json({ error: "Failed to update payment method" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const id = new URL(req.url).searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    await prisma.paymentMethod.deleteMany({
      where: { id, businessProfileId: ctx.activeProfileId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/settings/payment error:", error);
    return NextResponse.json({ error: "Failed to delete payment method" }, { status: 500 });
  }
}
