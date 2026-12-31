import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";

const updateKotSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["NEW", "PREPARING", "READY", "SERVED"]),
});

export async function GET(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const station = searchParams.get("station");

    const tickets = await prisma.kitchenTicket.findMany({
      where: {
        businessProfileId: ctx.activeProfileId,
        status: { in: ["NEW", "PREPARING", "READY"] },
        ...(station && station !== "ALL" ? { station } : {}),
      },
      include: {
        order: {
          select: {
            id: true,
            orderNo: true,
            orderType: true,
            customerName: true,
            table: { select: { label: true } },
          },
        },
      },
      orderBy: { printedAt: "asc" },
    });

    return NextResponse.json({
      tickets: tickets.map((t) => {
        let items: Array<{ name: string; qty: number; foodType: string; note?: string }> = [];
        try {
          items = JSON.parse(t.itemsJson);
        } catch {
          items = [];
        }
        return { ...t, items };
      }),
    });
  } catch (error) {
    console.error("GET /api/restaurant/kds error:", error);
    return NextResponse.json({ error: "Failed to load kitchen tickets" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = updateKotSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid KOT update" }, { status: 400 });

    const existing = await prisma.kitchenTicket.findFirst({
      where: { id: parsed.data.id, businessProfileId: ctx.activeProfileId },
    });
    if (!existing) return NextResponse.json({ error: "KOT not found" }, { status: 404 });

    const ticket = await prisma.kitchenTicket.update({
      where: { id: existing.id },
      data: {
        status: parsed.data.status,
        ...(parsed.data.status === "READY" || parsed.data.status === "SERVED"
          ? { completedAt: new Date() }
          : {}),
      },
    });

    if (parsed.data.status === "READY") {
      await prisma.restaurantOrder.updateMany({
        where: { id: existing.orderId, businessProfileId: ctx.activeProfileId, status: "KOT_SENT" },
        data: { status: "READY" },
      });
    }

    return NextResponse.json({ ticket });
  } catch (error) {
    console.error("PATCH /api/restaurant/kds error:", error);
    return NextResponse.json({ error: "Failed to update KOT" }, { status: 500 });
  }
}
