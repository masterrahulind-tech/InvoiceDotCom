import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";

const createNfcSchema = z.object({
  label: z.string().trim().min(1).max(100),
  targetType: z.enum(["ALL", "MENU", "REVIEW", "LOYALTY"]).default("ALL"),
  tableId: z.string().optional().nullable(),
});

const patchNfcSchema = z.object({
  id: z.string().min(1),
  active: z.boolean().optional(),
  label: z.string().trim().min(1).max(100).optional(),
  targetType: z.enum(["ALL", "MENU", "REVIEW", "LOYALTY"]).optional(),
});

export async function GET() {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const [cards, tables] = await Promise.all([
      prisma.nfcCard.findMany({
        where: { businessProfileId: ctx.activeProfileId },
        include: { table: { select: { id: true, label: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.restaurantTable.findMany({
        where: { businessProfileId: ctx.activeProfileId },
        select: { id: true, label: true },
        orderBy: { label: "asc" },
      }),
    ]);

    return NextResponse.json({ cards, tables });
  } catch (error) {
    console.error("GET /api/restaurant/nfc error:", error);
    return NextResponse.json({ error: "Failed to load NFC cards" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = createNfcSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid NFC card details" }, { status: 400 });
    }

    if (parsed.data.tableId) {
      const owned = await prisma.restaurantTable.findFirst({
        where: { id: parsed.data.tableId, businessProfileId: ctx.activeProfileId },
        select: { id: true },
      });
      if (!owned) return NextResponse.json({ error: "Table not found" }, { status: 404 });
    }

    const card = await prisma.nfcCard.create({
      data: {
        businessProfileId: ctx.activeProfileId,
        label: parsed.data.label,
        targetType: parsed.data.targetType,
        tableId: parsed.data.tableId || null,
      },
      include: { table: { select: { id: true, label: true } } },
    });

    return NextResponse.json({ card }, { status: 201 });
  } catch (error) {
    console.error("POST /api/restaurant/nfc error:", error);
    return NextResponse.json({ error: "Failed to create NFC card" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = patchNfcSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 });

    const existing = await prisma.nfcCard.findFirst({
      where: { id: parsed.data.id, businessProfileId: ctx.activeProfileId },
    });
    if (!existing) return NextResponse.json({ error: "Card not found" }, { status: 404 });

    const card = await prisma.nfcCard.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.active !== undefined ? { active: parsed.data.active } : {}),
        ...(parsed.data.label !== undefined ? { label: parsed.data.label } : {}),
        ...(parsed.data.targetType !== undefined ? { targetType: parsed.data.targetType } : {}),
      },
    });

    return NextResponse.json({ card });
  } catch (error) {
    console.error("PATCH /api/restaurant/nfc error:", error);
    return NextResponse.json({ error: "Failed to update NFC card" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    await prisma.nfcCard.deleteMany({
      where: { id, businessProfileId: ctx.activeProfileId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/restaurant/nfc error:", error);
    return NextResponse.json({ error: "Failed to delete NFC card" }, { status: 500 });
  }
}
