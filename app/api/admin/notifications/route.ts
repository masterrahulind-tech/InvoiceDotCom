import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/admin-auth";

const createNotificationSchema = z.object({
  title: z.string().trim().min(2).max(120),
  message: z.string().trim().min(2).max(1000),
  type: z.enum(["INFO", "UPDATE", "WARNING", "PROMO", "FESTIVAL", "AD"]).default("UPDATE"),
  targetVertical: z.string().trim().min(1).max(40).default("ALL"),
  targetProfileId: z.string().trim().optional().nullable(),
  ctaLabel: z.string().trim().max(40).optional().nullable(),
  ctaUrl: z.string().trim().max(300).optional().nullable(),
  startsAt: z.string().optional().nullable(),
  expiresAt: z.string().optional().nullable(),
});

const patchNotificationSchema = z.object({
  id: z.string().min(1),
  active: z.boolean(),
});

export async function GET() {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [notifications, tenants] = await Promise.all([
    prisma.systemNotification.findMany({
      include: { _count: { select: { reads: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.businessProfile.findMany({
      select: { id: true, businessName: true, vertical: true },
      orderBy: { businessName: "asc" },
    }),
  ]);

  const tenantMap = new Map(tenants.map((t) => [t.id, t.businessName]));

  return NextResponse.json({
    notifications: notifications.map((n) => ({
      ...n,
      readCount: n._count.reads,
      targetBusinessName: n.targetProfileId ? tenantMap.get(n.targetProfileId) || "Unknown" : null,
    })),
    tenants,
  });
}

export async function POST(req: NextRequest) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = createNotificationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid notification payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.ctaUrl && !/^(\/|https?:\/\/)/i.test(d.ctaUrl)) {
      return NextResponse.json(
        { error: "CTA URL must start with / or https://" },
        { status: 400 }
      );
    }

    const notification = await prisma.systemNotification.create({
      data: {
        title: d.title,
        message: d.message,
        type: d.type,
        targetVertical: d.targetProfileId ? "ALL" : d.targetVertical,
        targetProfileId: d.targetProfileId || null,
        ctaLabel: d.ctaLabel || null,
        ctaUrl: d.ctaUrl || null,
        startsAt: d.startsAt ? new Date(d.startsAt) : null,
        expiresAt: d.expiresAt ? new Date(d.expiresAt) : null,
        createdById: admin.id,
      },
    });

    return NextResponse.json({ notification }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/notifications error:", error);
    return NextResponse.json({ error: "Failed to send notification" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = patchNotificationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update" }, { status: 400 });
  }

  const notification = await prisma.systemNotification.update({
    where: { id: parsed.data.id },
    data: { active: parsed.data.active },
  });

  return NextResponse.json({ notification });
}

export async function DELETE(req: NextRequest) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  await prisma.systemNotification.deleteMany({ where: { id } });
  return NextResponse.json({ success: true });
}
