import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";
import { recordTelemetry } from "@/lib/telemetry";

const addItemsSchema = z.object({
  action: z.literal("kot"),
  items: z
    .array(
      z.object({
        menuItemId: z.string().optional().nullable(),
        name: z.string().trim().min(1),
        foodType: z.enum(["VEG", "NON_VEG", "EGG", "VEGAN"]).optional().default("VEG"),
        qty: z.coerce.number().finite().positive(),
        unitPrice: z.coerce.number().finite().min(0),
        taxRate: z.coerce.number().finite().min(0).max(28).optional().default(5),
        station: z.string().trim().max(30).optional().default("MAIN"),
        note: z.string().trim().max(250).optional().nullable(),
      })
    )
    .optional(),
  notes: z.string().trim().max(300).optional().nullable(),
});

const settleSchema = z.object({
  action: z.literal("settle"),
  paymentMode: z.enum(["cash", "upi", "card", "split"]).default("upi"),
  splitCashAmount: z.coerce.number().finite().min(0).optional().default(0),
  splitUpiAmount: z.coerce.number().finite().min(0).optional().default(0),
  discountAmount: z.coerce.number().finite().min(0).optional().default(0),
  couponCode: z.string().trim().max(30).optional().nullable(),
  redeemPoints: z.coerce.number().finite().min(0).optional().default(0),
  customerName: z.string().trim().max(120).optional().nullable(),
  customerPhone: z.string().trim().max(30).optional().nullable(),
});

const cancelSchema = z.object({
  action: z.literal("cancel"),
});

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const order = await prisma.restaurantOrder.findFirst({
      where: { id, businessProfileId: ctx.activeProfileId },
      include: { items: true, table: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const body = await req.json();

    if (body?.action === "cancel") {
      const parsed = cancelSchema.safeParse(body);
      if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

      await prisma.$transaction(async (tx) => {
        await tx.restaurantOrder.update({
          where: { id: order.id },
          data: { status: "CANCELLED" },
        });
        if (order.tableId) {
          await tx.restaurantTable.updateMany({
            where: { id: order.tableId, businessProfileId: ctx.activeProfileId },
            data: { status: "FREE", activeOrderId: null },
          });
        }
      });
      return NextResponse.json({ success: true });
    }

    if (body?.action === "kot") {
      const parsed = addItemsSchema.safeParse(body);
      if (!parsed.success) return NextResponse.json({ error: "Invalid KOT payload" }, { status: 400 });

      const nextRound = order.kotRound + 1;
      const newItems = parsed.data.items || [];

      const menuItemIds = newItems
        .map((i) => i.menuItemId)
        .filter((itemId): itemId is string => Boolean(itemId));
      if (menuItemIds.length > 0) {
        const ownedMenu = await prisma.menuItem.findMany({
          where: { id: { in: menuItemIds }, businessProfileId: ctx.activeProfileId },
          select: { id: true },
        });
        const ownedSet = new Set(ownedMenu.map((m) => m.id));
        if (menuItemIds.some((itemId) => !ownedSet.has(itemId))) {
          return NextResponse.json(
            { error: "One or more menu items do not belong to this business." },
            { status: 403 }
          );
        }
      }

      const updated = await prisma.$transaction(async (tx) => {
        let addedSubtotal = 0;
        let addedTax = 0;

        for (const item of newItems) {
          const lineSub = round2(item.qty * item.unitPrice);
          addedSubtotal = round2(addedSubtotal + lineSub);
          addedTax = round2(addedTax + lineSub * (item.taxRate / 100));
          await tx.restaurantOrderItem.create({
            data: {
              orderId: order.id,
              menuItemId: item.menuItemId || null,
              nameSnapshot: item.name,
              foodType: item.foodType,
              qty: item.qty,
              unitPrice: item.unitPrice,
              taxRate: item.taxRate,
              station: item.station,
              note: item.note || null,
              kotBatchNo: nextRound,
            },
          });
        }

        const kotSourceItems =
          newItems.length > 0
            ? newItems.map((i) => ({
                name: i.name,
                qty: i.qty,
                foodType: i.foodType,
                station: i.station || "MAIN",
                note: i.note || "",
              }))
            : order.items
                .filter((i) => i.kotBatchNo === null)
                .map((i) => ({
                  name: i.nameSnapshot,
                  qty: i.qty,
                  foodType: i.foodType,
                  station: i.station || "MAIN",
                  note: i.note || "",
                }));

        if (newItems.length === 0) {
          await tx.restaurantOrderItem.updateMany({
            where: { orderId: order.id, kotBatchNo: null },
            data: { kotBatchNo: nextRound },
          });
        }

        if (kotSourceItems.length > 0) {
          const byStation = new Map<string, typeof kotSourceItems>();
          for (const it of kotSourceItems) {
            const list = byStation.get(it.station) || [];
            list.push(it);
            byStation.set(it.station, list);
          }
          let idx = 0;
          for (const [station, items] of byStation) {
            idx += 1;
            await tx.kitchenTicket.create({
              data: {
                businessProfileId: ctx.activeProfileId,
                orderId: order.id,
                kotNo: `KOT-${order.orderNo.replace("ORD-", "")}-${nextRound}${idx > 1 ? String.fromCharCode(64 + idx) : ""}`,
                station,
                status: "NEW",
                notes: parsed.data.notes || order.notes || null,
                itemsJson: JSON.stringify(items),
              },
            });
          }
        }

        const newSubtotal = round2(order.subtotal + addedSubtotal);
        const newTax = round2(order.taxAmount + addedTax);
        const newGrand = round2(newSubtotal + order.serviceChargeAmount + newTax - order.discountAmount - order.loyaltyDiscount);

        return tx.restaurantOrder.update({
          where: { id: order.id },
          data: {
            kotRound: nextRound,
            status: "KOT_SENT",
            subtotal: newSubtotal,
            taxAmount: newTax,
            grandTotal: Math.max(0, newGrand),
          },
          include: { items: true, kitchenTickets: true, table: true },
        });
      });

      return NextResponse.json({ order: updated });
    }

    if (body?.action === "settle") {
      const parsed = settleSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid settlement details" }, { status: 400 });
      }

      const settings = await prisma.restaurantSettings.findUnique({
        where: { businessProfileId: ctx.activeProfileId },
      });

      const phone = (parsed.data.customerPhone || order.customerPhone || "").trim();
      const rawName = (parsed.data.customerName || order.customerName || "").trim();
      const custName =
        rawName || (order.table?.label ? `Table ${order.table.label}` : "Walk-in Guest");
      const manualDiscount = Math.min(order.subtotal, Math.max(0, parsed.data.discountAmount));

      let couponCodeUsed: string | null = null;
      let couponDiscount = 0;
      let loyaltyDiscount = 0;
      let pointsRedeemed = 0;
      let pointsEarned = 0;

      const settledResult = await prisma.$transaction(async (tx) => {
        const guestAccount = phone
          ? await tx.loyaltyAccount.findUnique({
              where: { businessProfileId_phone: { businessProfileId: ctx.activeProfileId, phone } },
            })
          : null;
        const isRegular = Boolean(guestAccount && guestAccount.visitCount >= 1);

        // Apply custom coupon or auto-reward coupon if valid
        const requestedCouponCode = parsed.data.couponCode?.trim().toUpperCase();
        if (requestedCouponCode) {
          const coupon = await tx.restaurantCoupon.findUnique({
            where: {
              businessProfileId_code: {
                businessProfileId: ctx.activeProfileId,
                code: requestedCouponCode,
              },
            },
          });
          const notExpired = !coupon?.expiresAt || coupon.expiresAt > new Date();
          const withinLimit =
            !coupon?.usageLimit || coupon.usedCount < coupon.usageLimit;
          const meetsMin = order.subtotal >= (coupon?.minOrderAmount ?? 0);
          const meetsRegular = !coupon?.regularOnly || isRegular;

          if (coupon && coupon.active && notExpired && withinLimit && meetsMin && meetsRegular) {
            const rawCoupon =
              coupon.discountType === "PERCENT"
                ? round2(order.subtotal * (coupon.discountValue / 100))
                : round2(coupon.discountValue);
            const capped = coupon.maxDiscountInr
              ? Math.min(rawCoupon, coupon.maxDiscountInr)
              : rawCoupon;
            couponDiscount = Math.min(capped, Math.max(0, order.subtotal - manualDiscount));
            couponCodeUsed = coupon.code;
            await tx.restaurantCoupon.update({
              where: { id: coupon.id },
              data: { usedCount: { increment: 1 } },
            });
          }
        }

        // Check & apply loyalty redemption if enabled & phone supplied
        if (settings?.loyaltyEnabled && phone && parsed.data.redeemPoints > 0) {
          if (guestAccount && guestAccount.pointsBalance >= settings.minRedeemPoints) {
            const maxAllowedInr = round2(order.subtotal * (settings.maxDiscountPct / 100));
            const requestedPoints = Math.min(parsed.data.redeemPoints, guestAccount.pointsBalance);
            const rawValue = round2(requestedPoints * settings.pointValueInr);
            loyaltyDiscount = Math.min(
              rawValue,
              maxAllowedInr,
              Math.max(0, order.subtotal - manualDiscount - couponDiscount)
            );
            pointsRedeemed = round2(loyaltyDiscount / settings.pointValueInr);
          }
        }

        const taxableTotal = Math.max(
          0,
          round2(order.subtotal - manualDiscount - couponDiscount - loyaltyDiscount)
        );
        const taxRatio = order.subtotal > 0 ? taxableTotal / order.subtotal : 0;
        const adjustedTax = round2(order.taxAmount * taxRatio);
        const cgst = round2(adjustedTax / 2);
        const sgst = round2(adjustedTax / 2);
        const finalGrandTotal = round2(taxableTotal + order.serviceChargeAmount + adjustedTax);

        // Save/update Guest Client record in this business DB
        let client = await tx.client.findFirst({
          where: {
            businessProfileId: ctx.activeProfileId,
            ...(phone ? { phone } : { name: custName }),
          },
        });
        if (!client) {
          client = await tx.client.create({
            data: {
              businessProfileId: ctx.activeProfileId,
              name: custName,
              phone: phone || null,
              partyType: "customer",
            },
          });
        } else if (custName && custName !== "Walk-in Guest" && client.name === "Guest") {
          client = await tx.client.update({
            where: { id: client.id },
            data: { name: custName },
          });
        }

        const invoiceCount = await tx.invoice.count({
          where: { businessProfileId: ctx.activeProfileId },
        });
        const invoiceNo = `REST-${String(invoiceCount + 1).padStart(4, "0")}`;

        // Create unified core GST Invoice + Payment row so GSTR-1 / P&L / Dashboard update automatically!
        const invoice = await tx.invoice.create({
          data: {
            invoiceNo,
            businessProfileId: ctx.activeProfileId,
            clientId: client.id,
            documentType: "INVOICE",
            billingType: "B2C",
            status: "paid",
            taxableAmount: taxableTotal,
            discountAmount: round2(manualDiscount + couponDiscount + loyaltyDiscount),
            cgstAmount: cgst,
            sgstAmount: sgst,
            igstAmount: 0,
            totalAmount: finalGrandTotal,
            paidAmount: finalGrandTotal,
            currency: "INR",
            notes: `Restaurant ${order.orderType} Order ${order.orderNo}${
              order.table ? ` · Table ${order.table.label}` : ""
            }`,
            lineItems: {
              create: order.items.map((it) => ({
                description: it.nameSnapshot,
                hsnCode: "996331",
                qty: it.qty,
                unit: "Plate",
                rate: it.unitPrice,
                taxPercent: it.taxRate,
                cgstAmount: round2((it.qty * it.unitPrice * (it.taxRate / 100)) / 2),
                sgstAmount: round2((it.qty * it.unitPrice * (it.taxRate / 100)) / 2),
                igstAmount: 0,
                amount: round2(it.qty * it.unitPrice),
              })),
            },
            payments: {
              create: {
                amount: finalGrandTotal,
                mode: parsed.data.paymentMode,
                status: "completed",
              },
            },
          },
        });

        // Save guest visit + earn loyalty points whenever phone is supplied
        if (phone) {
          pointsEarned = settings?.loyaltyEnabled
            ? round2((finalGrandTotal / 100) * settings.pointsPer100)
            : 0;
          await tx.loyaltyAccount.upsert({
            where: { businessProfileId_phone: { businessProfileId: ctx.activeProfileId, phone } },
            update: {
              name: custName,
              pointsBalance: { increment: round2(pointsEarned - pointsRedeemed) },
              totalSpent: { increment: finalGrandTotal },
              visitCount: { increment: 1 },
              lastVisitAt: new Date(),
            },
            create: {
              businessProfileId: ctx.activeProfileId,
              phone,
              name: custName,
              pointsBalance: Math.max(0, pointsEarned),
              totalSpent: finalGrandTotal,
              visitCount: 1,
              lastVisitAt: new Date(),
            },
          });
        }

        const splitCash =
          parsed.data.paymentMode === "split" ? round2(parsed.data.splitCashAmount) : 0;
        const splitUpi =
          parsed.data.paymentMode === "split"
            ? round2(parsed.data.splitUpiAmount || Math.max(0, finalGrandTotal - splitCash))
            : 0;

        const updatedOrder = await tx.restaurantOrder.update({
          where: { id: order.id },
          data: {
            status: "SETTLED",
            customerName: custName,
            customerPhone: phone || null,
            discountAmount: manualDiscount,
            couponCode: couponCodeUsed,
            couponDiscount,
            loyaltyDiscount,
            loyaltyPointsRedeemed: pointsRedeemed,
            loyaltyPointsEarned: pointsEarned,
            taxAmount: adjustedTax,
            grandTotal: finalGrandTotal,
            paidAmount: finalGrandTotal,
            paymentMode: parsed.data.paymentMode,
            splitCashAmount: splitCash,
            splitUpiAmount: splitUpi,
            invoiceId: invoice.id,
            settledAt: new Date(),
          },
          include: { items: true, table: true },
        });

        if (order.tableId) {
          await tx.restaurantTable.updateMany({
            where: { id: order.tableId, businessProfileId: ctx.activeProfileId },
            data: { status: "FREE", activeOrderId: null },
          });
        }

        return { order: updatedOrder, invoice };
      });

      await recordTelemetry({
        userId: ctx.user.id,
        businessProfileId: ctx.activeProfileId,
        eventType: "PAYMENT",
        request: req,
        amount: settledResult.order.grandTotal,
        metadata: {
          orderNo: settledResult.order.orderNo,
          paymentMode: settledResult.order.paymentMode,
        },
      });

      return NextResponse.json(settledResult);
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (error) {
    console.error("POST /api/restaurant/orders/[id] error:", error);
    return NextResponse.json({ error: "Failed to process order action" }, { status: 500 });
  }
}
