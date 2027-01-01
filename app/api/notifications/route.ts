import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";

const markReadSchema = z.object({
  ids: z.array(z.string().min(1)).max(100),
});

export async function GET() {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const profile = await prisma.businessProfile.findUnique({
      where: { id: ctx.activeProfileId },
      select: { id: true, vertical: true },
    });
    if (!profile) return NextResponse.json({ notifications: [], unreadCount: 0 });

    const now = new Date();
    const notifications = await prisma.systemNotification.findMany({
      where: {
        active: true,
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
          {
            OR: [
              { targetProfileId: profile.id },
              {
                targetProfileId: null,
                targetVertical: { in: ["ALL", profile.vertical] },
              },
            ],
          },
        ],
      },
      include: {
        reads: {
          where: { userId: ctx.user.id },
          select: { id: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 25,
    });

    const formatted = notifications.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      type: n.type,
      ctaLabel: n.ctaLabel,
      ctaUrl: n.ctaUrl,
      createdAt: n.createdAt.toISOString(),
      isRead: n.reads.length > 0,
    }));

    return NextResponse.json({
      notifications: formatted,
      unreadCount: formatted.filter((n) => !n.isRead).length,
    });
  } catch (error) {
    console.error("GET /api/notifications error:", error);
    return NextResponse.json({ error: "Failed to load notifications" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = markReadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    await Promise.all(
      parsed.data.ids.map((notificationId) =>
        prisma.notificationRead.upsert({
          where: {
            notificationId_userId: { notificationId, userId: ctx.user.id },
          },
          update: {},
          create: { notificationId, userId: ctx.user.id },
        })
      )
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("POST /api/notifications error:", error);
    return NextResponse.json({ error: "Failed to mark read" }, { status: 500 });
  }
}
