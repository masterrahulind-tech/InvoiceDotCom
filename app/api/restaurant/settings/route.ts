import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext, hasActiveRole } from "@/lib/auth";

const settingsSchema = z.object({
  loyaltyEnabled: z.boolean().optional(),
  pointsPer100: z.coerce.number().finite().min(0).max(100).optional(),
  pointValueInr: z.coerce.number().finite().min(0.1).max(100).optional(),
  minRedeemPoints: z.coerce.number().finite().min(0).max(10000).optional(),
  maxDiscountPct: z.coerce.number().finite().min(0).max(100).optional(),
  serviceChargePct: z.coerce.number().finite().min(0).max(25).optional(),
  defaultGstRate: z.coerce.number().finite().min(0).max(28).optional(),
  googleReviewUrl: z.string().trim().max(500).optional().nullable(),
  nfcMenuEnabled: z.boolean().optional(),
  receiptHeader: z.string().trim().max(250).optional().nullable(),
  receiptFooter: z.string().trim().max(250).optional().nullable(),
  printerPaperSize: z.enum(["2in", "3in"]).optional(),
  printerMode: z.enum(["fast", "unicode"]).optional(),
  printerExtraLines: z.coerce.number().int().min(0).max(10).optional(),
  printerName: z.string().trim().max(120).optional().nullable(),
  fssaiNumber: z.string().trim().max(30).optional().nullable(),
  outletType: z.string().trim().max(60).optional().nullable(),
  outletCategory: z.string().trim().max(60).optional().nullable(),
  seatingCapacity: z.coerce.number().int().min(0).max(2000).optional().nullable(),
  contactPhone: z.string().trim().max(30).optional().nullable(),
  onlineLink1: z.string().trim().max(500).optional().nullable(),
  onlineLink2: z.string().trim().max(500).optional().nullable(),
});

export async function GET() {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    let settings = await prisma.restaurantSettings.findUnique({
      where: { businessProfileId: ctx.activeProfileId },
    });

    if (!settings) {
      settings = await prisma.restaurantSettings.create({
        data: { businessProfileId: ctx.activeProfileId },
      });
    }

    return NextResponse.json({ settings });
  } catch (error) {
    console.error("GET /api/restaurant/settings error:", error);
    return NextResponse.json({ error: "Failed to load settings" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasActiveRole(ctx, ["OWNER", "MANAGER"])) {
      return NextResponse.json(
        { error: "Only owners or managers can update outlet settings" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid settings", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    for (const urlField of ["googleReviewUrl", "onlineLink1", "onlineLink2"] as const) {
      const val = data[urlField];
      if (val && val.length > 0 && !/^https?:\/\//i.test(val)) {
        return NextResponse.json(
          { error: `Links must start with https:// or http://` },
          { status: 400 }
        );
      }
    }

    const settings = await prisma.restaurantSettings.upsert({
      where: { businessProfileId: ctx.activeProfileId },
      update: data,
      create: {
        businessProfileId: ctx.activeProfileId,
        ...data,
      },
    });

    return NextResponse.json({ settings });
  } catch (error) {
    console.error("POST /api/restaurant/settings error:", error);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
