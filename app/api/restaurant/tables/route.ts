import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";

const areaSchema = z.object({
  name: z.string().trim().min(1).max(80),
  branchId: z.string().optional().nullable(),
});

const tableSchema = z.object({
  areaId: z.string().optional().nullable(),
  label: z.string().trim().min(1).max(30),
  capacity: z.coerce.number().int().min(1).max(40).default(4),
});

const updateTableSchema = z.object({
  id: z.string().min(1),
  areaId: z.string().optional().nullable(),
  label: z.string().trim().min(1).max(30).optional(),
  capacity: z.coerce.number().int().min(1).max(40).optional(),
  status: z.enum(["FREE", "OCCUPIED", "BILL_PRINTED", "RESERVED"]).optional(),
});

export async function GET() {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const [areas, tables] = await Promise.all([
      prisma.restaurantArea.findMany({
        where: { businessProfileId: ctx.activeProfileId },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      }),
      prisma.restaurantTable.findMany({
        where: { businessProfileId: ctx.activeProfileId },
        include: {
          area: { select: { id: true, name: true } },
        },
        orderBy: { label: "asc" },
      }),
    ]);

    // Fetch active order summaries for occupied tables
    const activeOrderIds = tables
      .map((t) => t.activeOrderId)
      .filter((id): id is string => Boolean(id));

    const activeOrders =
      activeOrderIds.length > 0
        ? await prisma.restaurantOrder.findMany({
            where: {
              id: { in: activeOrderIds },
              businessProfileId: ctx.activeProfileId,
            },
            select: {
              id: true,
              orderNo: true,
              status: true,
              grandTotal: true,
              guestCount: true,
              customerName: true,
              createdAt: true,
              items: { select: { id: true, qty: true } },
            },
          })
        : [];

    const orderMap = new Map(activeOrders.map((o) => [o.id, o]));

    return NextResponse.json({
      areas,
      tables: tables.map((t) => ({
        ...t,
        activeOrder: t.activeOrderId ? orderMap.get(t.activeOrderId) ?? null : null,
      })),
    });
  } catch (error) {
    console.error("GET /api/restaurant/tables error:", error);
    return NextResponse.json({ error: "Failed to load tables" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();

    // Create Area or Table based on body.kind
    if (body?.kind === "area") {
      const parsed = areaSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid area details" }, { status: 400 });
      }
      if (parsed.data.branchId) {
        const ownedBranch = await prisma.branch.findFirst({
          where: { id: parsed.data.branchId, businessProfileId: ctx.activeProfileId },
          select: { id: true },
        });
        if (!ownedBranch) {
          return NextResponse.json({ error: "Outlet not found" }, { status: 404 });
        }
      }
      const area = await prisma.restaurantArea.create({
        data: {
          businessProfileId: ctx.activeProfileId,
          name: parsed.data.name,
          branchId: parsed.data.branchId || null,
        },
      });
      return NextResponse.json({ area }, { status: 201 });
    }

    const parsed = tableSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid table details", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    let ownedArea: { id: string; branchId: string | null } | null = null;
    if (parsed.data.areaId && parsed.data.areaId !== "AUTO") {
      ownedArea = await prisma.restaurantArea.findFirst({
        where: { id: parsed.data.areaId, businessProfileId: ctx.activeProfileId },
        select: { id: true, branchId: true },
      });
    } else {
      ownedArea = await prisma.restaurantArea.findFirst({
        where: { businessProfileId: ctx.activeProfileId },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: { id: true, branchId: true },
      });
      if (!ownedArea) {
        const createdArea = await prisma.restaurantArea.create({
          data: { businessProfileId: ctx.activeProfileId, name: "Main Hall" },
          select: { id: true, branchId: true },
        });
        ownedArea = createdArea;
      }
    }
    if (!ownedArea) {
      return NextResponse.json({ error: "Floor area not found" }, { status: 404 });
    }

    const table = await prisma.restaurantTable.create({
      data: {
        businessProfileId: ctx.activeProfileId,
        areaId: ownedArea.id,
        branchId: ownedArea.branchId,
        label: parsed.data.label,
        capacity: parsed.data.capacity,
      },
    });

    return NextResponse.json({ table }, { status: 201 });
  } catch (error) {
    console.error("POST /api/restaurant/tables error:", error);
    return NextResponse.json({ error: "Failed to create table/area" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = updateTableSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid table update" }, { status: 400 });
    }

    const existing = await prisma.restaurantTable.findFirst({
      where: { id: parsed.data.id, businessProfileId: ctx.activeProfileId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Table not found" }, { status: 404 });
    }

    if (parsed.data.areaId) {
      const ownedArea = await prisma.restaurantArea.findFirst({
        where: { id: parsed.data.areaId, businessProfileId: ctx.activeProfileId },
        select: { id: true },
      });
      if (!ownedArea) {
        return NextResponse.json({ error: "Invalid area" }, { status: 400 });
      }
    }

    const table = await prisma.restaurantTable.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.areaId !== undefined && parsed.data.areaId !== null
          ? { areaId: parsed.data.areaId }
          : {}),
        ...(parsed.data.label !== undefined ? { label: parsed.data.label } : {}),
        ...(parsed.data.capacity !== undefined ? { capacity: parsed.data.capacity } : {}),
        ...(parsed.data.status !== undefined
          ? {
              status: parsed.data.status,
              ...(parsed.data.status === "FREE" ? { activeOrderId: null } : {}),
            }
          : {}),
      },
    });

    return NextResponse.json({ table });
  } catch (error) {
    console.error("PATCH /api/restaurant/tables error:", error);
    return NextResponse.json({ error: "Failed to update table" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const kind = searchParams.get("kind");

    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    if (kind === "area") {
      await prisma.restaurantArea.deleteMany({
        where: { id, businessProfileId: ctx.activeProfileId },
      });
    } else {
      await prisma.restaurantTable.deleteMany({
        where: { id, businessProfileId: ctx.activeProfileId },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/restaurant/tables error:", error);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
