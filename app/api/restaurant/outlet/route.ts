import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext, hasActiveRole } from "@/lib/auth";

const outletUpdateSchema = z.object({
  businessName: z.string().trim().min(1).max(160).optional(),
  address: z.string().trim().max(400).optional().nullable(),
  gstin: z.string().trim().max(30).optional().nullable(),
  upiId: z.string().trim().max(120).optional().nullable(),
  logoUrl: z.string().max(1_500_000).optional().nullable(),
  contactPhone: z.string().trim().max(30).optional().nullable(),
  outletType: z.string().trim().max(60).optional().nullable(),
  outletCategory: z.string().trim().max(60).optional().nullable(),
  seatingCapacity: z.coerce.number().int().min(0).max(2000).optional().nullable(),
  fssaiNumber: z.string().trim().max(30).optional().nullable(),
  defaultGstRate: z.coerce.number().finite().min(0).max(28).optional(),
  receiptFooter: z.string().trim().max(250).optional().nullable(),
  googleReviewUrl: z.string().trim().max(500).optional().nullable(),
  onlineLink1: z.string().trim().max(500).optional().nullable(),
  onlineLink2: z.string().trim().max(500).optional().nullable(),
});

export async function GET() {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const [profile, settingsRaw, counts] = await Promise.all([
      prisma.businessProfile.findUnique({
        where: { id: ctx.activeProfileId },
        include: {
          user: { select: { name: true, email: true, phone: true } },
          subscription: { include: { plan: true } },
          branches: { orderBy: [{ isMain: "desc" }, { createdAt: "asc" }] },
        },
      }),
      prisma.restaurantSettings.findUnique({
        where: { businessProfileId: ctx.activeProfileId },
      }),
      Promise.all([
        prisma.restaurantTable.count({ where: { businessProfileId: ctx.activeProfileId } }),
        prisma.menuItem.count({ where: { businessProfileId: ctx.activeProfileId } }),
        prisma.restaurantOrder.count({ where: { businessProfileId: ctx.activeProfileId } }),
      ]),
    ]);

    if (!profile) {
      return NextResponse.json({ error: "Business profile not found" }, { status: 404 });
    }

    const settings =
      settingsRaw ??
      (await prisma.restaurantSettings.create({
        data: { businessProfileId: ctx.activeProfileId },
      }));

    return NextResponse.json({
      profile: {
        id: profile.id,
        businessName: profile.businessName,
        businessType: profile.businessType,
        vertical: profile.vertical,
        gstin: profile.gstin,
        address: profile.address,
        upiId: profile.upiId,
        logoUrl: profile.logoUrl,
        currency: profile.currency,
        country: profile.country,
        taxSystem: profile.taxSystem,
        ownerName: profile.user.name,
        ownerEmail: profile.user.email,
        ownerPhone: profile.user.phone,
        branchesCount: profile.branches.length,
        subscription: profile.subscription
          ? {
              status: profile.subscription.status,
              planName: profile.subscription.plan.name,
              priceMonthly: profile.subscription.plan.priceMonthly,
              currentPeriodEnd: profile.subscription.currentPeriodEnd,
            }
          : null,
      },
      settings,
      usage: {
        tablesCount: counts[0],
        menuItemsCount: counts[1],
        ordersCount: counts[2],
      },
    });
  } catch (error) {
    console.error("GET /api/restaurant/outlet error:", error);
    return NextResponse.json({ error: "Failed to load outlet info" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasActiveRole(ctx, ["OWNER", "MANAGER"])) {
      return NextResponse.json(
        { error: "Only owners or managers can edit outlet details" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = outletUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid outlet details", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    for (const key of ["googleReviewUrl", "onlineLink1", "onlineLink2"] as const) {
      const val = d[key];
      if (val && val.length > 0 && !/^https?:\/\//i.test(val)) {
        return NextResponse.json(
          { error: "Online links must start with https:// or http://" },
          { status: 400 }
        );
      }
    }

    if (
      d.logoUrl &&
      d.logoUrl.length > 0 &&
      !/^(https?:\/\/|data:image\/(png|jpeg|jpg|webp|gif);base64,)/i.test(d.logoUrl)
    ) {
      return NextResponse.json({ error: "Invalid logo format" }, { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.businessProfile.update({
        where: { id: ctx.activeProfileId },
        data: {
          ...(d.businessName !== undefined ? { businessName: d.businessName } : {}),
          ...(d.address !== undefined ? { address: d.address || null } : {}),
          ...(d.gstin !== undefined ? { gstin: d.gstin ? d.gstin.toUpperCase() : null } : {}),
          ...(d.upiId !== undefined ? { upiId: d.upiId || null } : {}),
          ...(d.logoUrl !== undefined ? { logoUrl: d.logoUrl || null } : {}),
        },
      });

      await tx.restaurantSettings.upsert({
        where: { businessProfileId: ctx.activeProfileId },
        update: {
          ...(d.contactPhone !== undefined ? { contactPhone: d.contactPhone || null } : {}),
          ...(d.outletType !== undefined ? { outletType: d.outletType || null } : {}),
          ...(d.outletCategory !== undefined ? { outletCategory: d.outletCategory || null } : {}),
          ...(d.seatingCapacity !== undefined ? { seatingCapacity: d.seatingCapacity } : {}),
          ...(d.fssaiNumber !== undefined ? { fssaiNumber: d.fssaiNumber || null } : {}),
          ...(d.defaultGstRate !== undefined ? { defaultGstRate: d.defaultGstRate } : {}),
          ...(d.receiptFooter !== undefined ? { receiptFooter: d.receiptFooter || null } : {}),
          ...(d.googleReviewUrl !== undefined ? { googleReviewUrl: d.googleReviewUrl || null } : {}),
          ...(d.onlineLink1 !== undefined ? { onlineLink1: d.onlineLink1 || null } : {}),
          ...(d.onlineLink2 !== undefined ? { onlineLink2: d.onlineLink2 || null } : {}),
        },
        create: {
          businessProfileId: ctx.activeProfileId,
          contactPhone: d.contactPhone || null,
          outletType: d.outletType || null,
          outletCategory: d.outletCategory || null,
          seatingCapacity: d.seatingCapacity ?? null,
          fssaiNumber: d.fssaiNumber || null,
          defaultGstRate: d.defaultGstRate ?? 5,
          receiptFooter: d.receiptFooter || "Thank you for dining with us! Visit again.",
          googleReviewUrl: d.googleReviewUrl || null,
          onlineLink1: d.onlineLink1 || null,
          onlineLink2: d.onlineLink2 || null,
        },
      });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PATCH /api/restaurant/outlet error:", error);
    return NextResponse.json({ error: "Failed to save outlet info" }, { status: 500 });
  }
}
