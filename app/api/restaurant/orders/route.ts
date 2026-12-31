import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";

const orderItemInputSchema = z.object({
  menuItemId: z.string().optional().nullable(),
  name: z.string().trim().min(1).max(150),
  foodType: z.enum(["VEG", "NON_VEG", "EGG", "VEGAN"]).optional().default("VEG"),
  qty: z.coerce.number().finite().positive(),
  unitPrice: z.coerce.number().finite().min(0),
  taxRate: z.coerce.number().finite().min(0).max(28).optional().default(5),
  station: z.string().trim().max(30).optional().default("MAIN"),
  note: z.string().trim().max(250).optional().nullable(),
});

const createOrderSchema = z.object({
  orderType: z.enum(["DINE_IN", "TAKEAWAY", "DELIVERY"]).default("DINE_IN"),
  tableId: z.string().optional().nullable(),
  customerName: z.string().trim().max(120).optional().nullable(),
  customerPhone: z.string().trim().max(30).optional().nullable(),
  guestCount: z.coerce.number().int().min(1).max(100).optional().default(1),
  notes: z.string().trim().max(400).optional().nullable(),
  items: z.array(orderItemInputSchema).min(1, "Add at least one item"),
  fireKot: z.boolean().optional().default(false),
});

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export async function GET(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const tableId = searchParams.get("tableId");

    const orders = await prisma.restaurantOrder.findMany({
      where: {
        businessProfileId: ctx.activeProfileId,
        ...(status === "active"
          ? { status: { in: ["OPEN", "KOT_SENT", "READY", "BILLED"] } }
          : status
          ? { status }
          : {}),
        ...(tableId ? { tableId } : {}),
      },
      include: {
        table: { select: { id: true, label: true, area: { select: { name: true } } } },
        items: { orderBy: { createdAt: "asc" } },
        kitchenTickets: { orderBy: { printedAt: "desc" } },
      },
      orderBy: { createdAt: "desc" },
      take: 60,
    });

    return NextResponse.json({ orders });
  } catch (error) {
    console.error("GET /api/restaurant/orders error:", error);
    return NextResponse.json({ error: "Failed to load orders" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid order data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.orderType === "DINE_IN" && data.tableId) {
      const table = await prisma.restaurantTable.findFirst({
        where: { id: data.tableId, businessProfileId: ctx.activeProfileId },
      });
      if (!table) {
        return NextResponse.json({ error: "Table not found" }, { status: 404 });
      }
    }

    const menuItemIds = data.items
      .map((i) => i.menuItemId)
      .filter((id): id is string => Boolean(id));
    if (menuItemIds.length > 0) {
      const ownedMenu = await prisma.menuItem.findMany({
        where: { id: { in: menuItemIds }, businessProfileId: ctx.activeProfileId },
        select: { id: true },
      });
      const ownedSet = new Set(ownedMenu.map((m) => m.id));
      if (menuItemIds.some((id) => !ownedSet.has(id))) {
        return NextResponse.json(
          { error: "One or more menu items do not belong to this business." },
          { status: 403 }
        );
      }
    }

    const settings = await prisma.restaurantSettings.findUnique({
      where: { businessProfileId: ctx.activeProfileId },
    });
    const serviceChargePct = settings?.serviceChargePct ?? 0;

    let subtotal = 0;
    let taxAmount = 0;
    for (const item of data.items) {
      const lineSub = round2(item.qty * item.unitPrice);
      subtotal = round2(subtotal + lineSub);
      taxAmount = round2(taxAmount + lineSub * (item.taxRate / 100));
    }
    const serviceChargeAmount = round2(subtotal * (serviceChargePct / 100));
    const grandTotal = round2(subtotal + serviceChargeAmount + taxAmount);

    const count = await prisma.restaurantOrder.count({
      where: { businessProfileId: ctx.activeProfileId },
    });
    const orderNo = `ORD-${String(count + 1).padStart(4, "0")}`;

    const order = await prisma.$transaction(async (tx) => {
      const kotRound = data.fireKot ? 1 : 0;

      const created = await tx.restaurantOrder.create({
        data: {
          businessProfileId: ctx.activeProfileId,
          orderNo,
          orderType: data.orderType,
          tableId: data.orderType === "DINE_IN" ? data.tableId || null : null,
          customerName: data.customerName || null,
          customerPhone: data.customerPhone || null,
          guestCount: data.guestCount,
          status: data.fireKot ? "KOT_SENT" : "OPEN",
          subtotal,
          serviceChargeAmount,
          taxAmount,
          grandTotal,
          notes: data.notes || null,
          kotRound,
          items: {
            create: data.items.map((item) => ({
              menuItemId: item.menuItemId || null,
              nameSnapshot: item.name,
              foodType: item.foodType,
              qty: item.qty,
              unitPrice: item.unitPrice,
              taxRate: item.taxRate,
              station: item.station,
              note: item.note || null,
              kotBatchNo: data.fireKot ? 1 : null,
              status: data.fireKot ? "PENDING" : "PENDING",
            })),
          },
        },
        include: {
          table: { select: { id: true, label: true } },
          items: true,
        },
      });

      if (data.customerPhone && data.customerPhone.trim().length >= 7) {
        const cleanPhone = data.customerPhone.trim();
        const existingClient = await tx.client.findFirst({
          where: { businessProfileId: ctx.activeProfileId, phone: cleanPhone },
          select: { id: true },
        });
        if (!existingClient) {
          await tx.client.create({
            data: {
              businessProfileId: ctx.activeProfileId,
              name: data.customerName?.trim() || "Guest",
              phone: cleanPhone,
              partyType: "customer",
            },
          });
        }
      }

      if (data.orderType === "DINE_IN" && data.tableId) {
        await tx.restaurantTable.updateMany({
          where: { id: data.tableId, businessProfileId: ctx.activeProfileId },
          data: { status: "OCCUPIED", activeOrderId: created.id },
        });
      }

      if (data.fireKot) {
        // Group KOT tickets by kitchenStation
        const byStation = new Map<string, typeof data.items>();
        for (const item of data.items) {
          const st = item.station || "MAIN";
          const arr = byStation.get(st) || [];
          arr.push(item);
          byStation.set(st, arr);
        }

        let stationIdx = 0;
        for (const [station, stationItems] of byStation) {
          stationIdx += 1;
          await tx.kitchenTicket.create({
            data: {
              businessProfileId: ctx.activeProfileId,
              orderId: created.id,
              kotNo: `KOT-${orderNo.replace("ORD-", "")}-1${stationIdx > 1 ? String.fromCharCode(64 + stationIdx) : ""}`,
              station,
              status: "NEW",
              notes: data.notes || null,
              itemsJson: JSON.stringify(
                stationItems.map((i) => ({
                  name: i.name,
                  qty: i.qty,
                  foodType: i.foodType,
                  note: i.note || "",
                }))
              ),
            },
          });
        }
      }

      return created;
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    console.error("POST /api/restaurant/orders error:", error);
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
  }
}
