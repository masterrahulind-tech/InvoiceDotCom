import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";

const itemInputSchema = z.object({
  menuItemId: z.string().optional().nullable(),
  name: z.string().trim().min(1).max(150),
  foodType: z.enum(["VEG", "NON_VEG", "EGG", "VEGAN"]).optional().default("VEG"),
  qty: z.coerce.number().finite().positive(),
  unitPrice: z.coerce.number().finite().min(0),
  taxRate: z.coerce.number().finite().min(0).max(28).optional().default(5),
  station: z.string().trim().max(30).optional().default("MAIN"),
  note: z.string().trim().max(250).optional().nullable(),
});

const syncTableOrderSchema = z.object({
  tableId: z.string().min(1),
  customerName: z.string().trim().max(120).optional().nullable(),
  customerPhone: z.string().trim().max(30).optional().nullable(),
  items: z.array(itemInputSchema).max(200),
});

const transferTableSchema = z.object({
  orderId: z.string().min(1),
  toTableId: z.string().min(1),
});

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * POST /api/restaurant/orders/table
 * Persists pending (un-KOT'd) items and guest details for a table in real time,
 * so multi-table orders survive tab switches, refreshes, and multi-device access.
 */
export async function POST(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = syncTableOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid table order payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { tableId, customerName, customerPhone, items } = parsed.data;

    const table = await prisma.restaurantTable.findFirst({
      where: { id: tableId, businessProfileId: ctx.activeProfileId },
      select: { id: true, label: true },
    });
    if (!table) {
      return NextResponse.json({ error: "Table not found" }, { status: 404 });
    }

    const menuItemIds = items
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

    const existing = await prisma.restaurantOrder.findFirst({
      where: {
        businessProfileId: ctx.activeProfileId,
        tableId,
        status: { in: ["OPEN", "KOT_SENT", "READY", "BILLED"] },
      },
      include: { items: true },
      orderBy: { createdAt: "desc" },
    });

    if (!existing && items.length === 0) {
      return NextResponse.json({ order: null });
    }

    const result = await prisma.$transaction(async (tx) => {
      // Save guest to Client CRM immediately if 7+ digit phone provided
      if (customerPhone && customerPhone.trim().length >= 7) {
        const cleanPhone = customerPhone.trim();
        const existingClient = await tx.client.findFirst({
          where: { businessProfileId: ctx.activeProfileId, phone: cleanPhone },
          select: { id: true },
        });
        if (!existingClient) {
          await tx.client.create({
            data: {
              businessProfileId: ctx.activeProfileId,
              name: customerName?.trim() || "Guest",
              phone: cleanPhone,
              partyType: "customer",
            },
          });
        }
      }

      if (!existing) {
        let subtotal = 0;
        let taxAmount = 0;
        for (const it of items) {
          const lineSub = round2(it.qty * it.unitPrice);
          subtotal = round2(subtotal + lineSub);
          taxAmount = round2(taxAmount + lineSub * (it.taxRate / 100));
        }
        const serviceChargeAmount = round2(subtotal * (serviceChargePct / 100));
        const grandTotal = round2(subtotal + serviceChargeAmount + taxAmount);

        const count = await tx.restaurantOrder.count({
          where: { businessProfileId: ctx.activeProfileId },
        });
        const orderNo = `ORD-${String(count + 1).padStart(4, "0")}`;

        const created = await tx.restaurantOrder.create({
          data: {
            businessProfileId: ctx.activeProfileId,
            orderNo,
            orderType: "DINE_IN",
            tableId,
            customerName: customerName?.trim() || null,
            customerPhone: customerPhone?.trim() || null,
            status: "OPEN",
            subtotal,
            serviceChargeAmount,
            taxAmount,
            grandTotal,
            kotRound: 0,
            items: {
              create: items.map((it) => ({
                menuItemId: it.menuItemId || null,
                nameSnapshot: it.name,
                foodType: it.foodType,
                qty: it.qty,
                unitPrice: it.unitPrice,
                taxRate: it.taxRate,
                station: it.station,
                note: it.note || null,
                kotBatchNo: null,
                status: "PENDING",
              })),
            },
          },
          include: {
            table: { select: { id: true, label: true } },
            items: { orderBy: { createdAt: "asc" } },
          },
        });

        await tx.restaurantTable.updateMany({
          where: { id: tableId, businessProfileId: ctx.activeProfileId },
          data: { status: "OCCUPIED", activeOrderId: created.id },
        });

        return created;
      }

      // Replace only pending (kotBatchNo === null) items; keep KOT'd items intact
      await tx.restaurantOrderItem.deleteMany({
        where: { orderId: existing.id, kotBatchNo: null },
      });

      if (items.length > 0) {
        await tx.restaurantOrderItem.createMany({
          data: items.map((it) => ({
            orderId: existing.id,
            menuItemId: it.menuItemId || null,
            nameSnapshot: it.name,
            foodType: it.foodType,
            qty: it.qty,
            unitPrice: it.unitPrice,
            taxRate: it.taxRate,
            station: it.station,
            note: it.note || null,
            kotBatchNo: null,
            status: "PENDING",
          })),
        });
      }

      const allItems = await tx.restaurantOrderItem.findMany({
        where: { orderId: existing.id },
        orderBy: { createdAt: "asc" },
      });

      if (allItems.length === 0) {
        await tx.restaurantOrder.update({
          where: { id: existing.id },
          data: { status: "CANCELLED", subtotal: 0, taxAmount: 0, grandTotal: 0 },
        });
        await tx.restaurantTable.updateMany({
          where: { id: tableId, businessProfileId: ctx.activeProfileId },
          data: { status: "FREE", activeOrderId: null },
        });
        return null;
      }

      let subtotal = 0;
      let taxAmount = 0;
      for (const it of allItems) {
        const lineSub = round2(it.qty * it.unitPrice);
        subtotal = round2(subtotal + lineSub);
        taxAmount = round2(taxAmount + lineSub * (it.taxRate / 100));
      }
      const serviceChargeAmount = round2(subtotal * (serviceChargePct / 100));
      const grandTotal = Math.max(
        0,
        round2(
          subtotal +
            serviceChargeAmount +
            taxAmount -
            existing.discountAmount -
            existing.loyaltyDiscount -
            existing.couponDiscount
        )
      );

      return tx.restaurantOrder.update({
        where: { id: existing.id },
        data: {
          ...(customerName !== undefined ? { customerName: customerName?.trim() || null } : {}),
          ...(customerPhone !== undefined ? { customerPhone: customerPhone?.trim() || null } : {}),
          subtotal,
          serviceChargeAmount,
          taxAmount,
          grandTotal,
        },
        include: {
          table: { select: { id: true, label: true } },
          items: { orderBy: { createdAt: "asc" } },
        },
      });
    });

    return NextResponse.json({ order: result });
  } catch (error) {
    console.error("POST /api/restaurant/orders/table error:", error);
    return NextResponse.json({ error: "Failed to save table order" }, { status: 500 });
  }
}

/**
 * PATCH /api/restaurant/orders/table
 * Transfers a running order from its current table to another free table.
 */
export async function PATCH(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = transferTableSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid table transfer" }, { status: 400 });
    }

    const [order, targetTable] = await Promise.all([
      prisma.restaurantOrder.findFirst({
        where: {
          id: parsed.data.orderId,
          businessProfileId: ctx.activeProfileId,
          status: { in: ["OPEN", "KOT_SENT", "READY", "BILLED"] },
        },
      }),
      prisma.restaurantTable.findFirst({
        where: { id: parsed.data.toTableId, businessProfileId: ctx.activeProfileId },
      }),
    ]);

    if (!order) return NextResponse.json({ error: "Active order not found" }, { status: 404 });
    if (!targetTable) return NextResponse.json({ error: "Target table not found" }, { status: 404 });
    if (targetTable.status !== "FREE") {
      return NextResponse.json({ error: "Target table is already occupied" }, { status: 409 });
    }

    await prisma.$transaction(async (tx) => {
      if (order.tableId) {
        await tx.restaurantTable.updateMany({
          where: { id: order.tableId, businessProfileId: ctx.activeProfileId },
          data: { status: "FREE", activeOrderId: null },
        });
      }
      await tx.restaurantOrder.update({
        where: { id: order.id },
        data: { tableId: targetTable.id, orderType: "DINE_IN" },
      });
      await tx.restaurantTable.update({
        where: { id: targetTable.id },
        data: { status: "OCCUPIED", activeOrderId: order.id },
      });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PATCH /api/restaurant/orders/table error:", error);
    return NextResponse.json({ error: "Failed to transfer table" }, { status: 500 });
  }
}
