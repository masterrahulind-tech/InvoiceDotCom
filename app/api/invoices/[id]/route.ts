import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";
import { invoiceCreateSchema } from "@/lib/validators/invoice";
import { computeInvoiceTotals } from "@/lib/invoice-tax";
import { cacheDel } from "@/lib/redis";

const recordPaymentSchema = z.object({
  amount: z.coerce.number().finite().positive("Payment amount must be greater than zero"),
  paymentMode: z
    .enum(["upi", "bank", "cash", "card", "cheque", "other"])
    .optional()
    .default("upi"),
  transactionRef: z.string().trim().max(120).optional().nullable(),
});

async function getAuthorizedInvoice(invoiceId: string, businessProfileIds: string[]) {
  return prisma.invoice.findFirst({
    where: {
      id: invoiceId,
      businessProfileId: { in: businessProfileIds },
    },
    include: {
      businessProfile: true,
      lineItems: true,
      customFields: true,
      client: true,
      payments: true,
    },
  });
}

// GET — get a single invoice
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await getActiveBusinessContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const invoice = await getAuthorizedInvoice(id, ctx.businessProfileIds);
  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  return NextResponse.json({ invoice });
}

// PUT — update an invoice using consistent GST tax calculation
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await getActiveBusinessContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await getAuthorizedInvoice(id, ctx.businessProfileIds);
  if (!existing) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = invoiceCreateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid invoice data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const {
      clientId,
      templateId,
      invoiceNo,
      billingType,
      placeOfSupply,
      status,
      currency,
      dueDate,
      notes,
      terms,
      vehicleNo,
      ewayBillNo,
      transportMode,
      lineItems,
      customFields = [],
    } = parsed.data;

    const client = await prisma.client.findFirst({
      where: { id: clientId, businessProfileId: existing.businessProfileId },
    });

    if (!client) {
      return NextResponse.json(
        { error: "Client not found under this business profile" },
        { status: 404 }
      );
    }

    // Verify all referenced inventory items belong to this business profile
    const itemIds = lineItems
      .map((item) => item.itemId)
      .filter((itemId): itemId is string => Boolean(itemId));
    if (itemIds.length > 0) {
      const ownedItems = await prisma.item.findMany({
        where: { id: { in: itemIds }, businessProfileId: existing.businessProfileId },
        select: { id: true },
      });
      const ownedSet = new Set(ownedItems.map((i) => i.id));
      if (itemIds.some((itemId) => !ownedSet.has(itemId))) {
        return NextResponse.json(
          { error: "One or more line items reference an invalid inventory item." },
          { status: 400 }
        );
      }
    }

    const hasGst = Boolean(existing.businessProfile.gstin);
    const supplierStateCode = existing.businessProfile.stateCode || "27";
    const placeOfSupplyCode = placeOfSupply || client.stateCode || supplierStateCode;

    const {
      computedLineItems,
      totalTaxableAmount,
      totalDiscountAmount,
      totalCgstAmount,
      totalSgstAmount,
      totalIgstAmount,
      grandTotal,
    } = computeInvoiceTotals(lineItems, {
      hasGst,
      supplierStateCode,
      placeOfSupplyCode,
    });

    const parsedDueDate = dueDate ? new Date(dueDate) : null;
    if (parsedDueDate && Number.isNaN(parsedDueDate.getTime())) {
      return NextResponse.json({ error: "Invalid due date" }, { status: 400 });
    }

    const updatedInvoice = await prisma.$transaction(async (tx) => {
      await tx.invoiceLineItem.deleteMany({ where: { invoiceId: id } });
      await tx.invoiceCustomField.deleteMany({ where: { invoiceId: id } });

      return tx.invoice.update({
        where: { id },
        data: {
          ...(invoiceNo ? { invoiceNo } : {}),
          clientId,
          templateId: templateId || null,
          billingType: billingType || existing.billingType,
          placeOfSupply: placeOfSupplyCode,
          status,
          taxableAmount: totalTaxableAmount,
          discountAmount: totalDiscountAmount,
          cgstAmount: totalCgstAmount,
          sgstAmount: totalSgstAmount,
          igstAmount: totalIgstAmount,
          totalAmount: grandTotal,
          currency,
          dueDate: parsedDueDate,
          notes,
          terms: terms ?? existing.terms,
          vehicleNo,
          ewayBillNo,
          transportMode: transportMode || existing.transportMode,
          lineItems: { create: computedLineItems },
          customFields: {
            create: customFields.map((cf) => ({
              fieldKey: cf.fieldKey,
              fieldValue: cf.fieldValue,
            })),
          },
        },
        include: {
          lineItems: true,
          customFields: true,
          client: true,
          businessProfile: true,
        },
      });
    });

    return NextResponse.json({ invoice: updatedInvoice });
  } catch (error) {
    console.error("Update invoice error:", error);
    return NextResponse.json({ error: "Failed to update invoice" }, { status: 500 });
  }
}

// DELETE — delete an invoice and restore deducted stock
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await getActiveBusinessContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await getAuthorizedInvoice(id, ctx.businessProfileIds);
  if (!existing) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  try {
    await prisma.$transaction(async (tx) => {
      // Restore inventory stock deducted for INVOICE documents
      if (existing.documentType === "INVOICE") {
        const stockItems = existing.lineItems.filter((item) => Boolean(item.itemId));
        if (stockItems.length > 0) {
          await Promise.all([
            ...stockItems.map((item) =>
              tx.item.updateMany({
                where: { id: item.itemId as string, businessProfileId: existing.businessProfileId },
                data: { stockQty: { increment: item.qty } },
              })
            ),
            tx.stockMovement.createMany({
              data: stockItems.map((item) => ({
                itemId: item.itemId as string,
                changeQty: item.qty,
                movementType: "return",
                referenceId: existing.id,
                notes: `Stock restored from deleted Invoice #${existing.invoiceNo}`,
              })),
            }),
          ]);
        }
      }

      await tx.invoiceLineItem.deleteMany({ where: { invoiceId: id } });
      await tx.invoiceCustomField.deleteMany({ where: { invoiceId: id } });
      await tx.payment.deleteMany({ where: { invoiceId: id } });
      await tx.activityLog.deleteMany({ where: { invoiceId: id } });
      await tx.partyTransaction.updateMany({
        where: { invoiceId: id },
        data: { invoiceId: null },
      });
      await tx.invoice.delete({ where: { id } });
    });

    await cacheDel(`dashboard:${existing.businessProfileId}`);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete invoice error:", error);
    return NextResponse.json({ error: "Failed to delete invoice" }, { status: 500 });
  }
}

// PATCH — record a validated payment settlement and create a Payment audit row
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await getActiveBusinessContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await getAuthorizedInvoice(id, ctx.businessProfileIds);
  if (!existing) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = recordPaymentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payment details", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { amount, paymentMode, transactionRef } = parsed.data;
    const newPaidAmount = existing.paidAmount + amount;
    const newStatus = newPaidAmount >= existing.totalAmount ? "paid" : "partially_paid";

    const updatedInvoice = await prisma.$transaction(async (tx) => {
      await tx.payment.create({
        data: {
          invoiceId: id,
          amount,
          mode: paymentMode,
          transactionRef: transactionRef || null,
          status: "completed",
        },
      });

      return tx.invoice.update({
        where: { id },
        data: {
          paidAmount: newPaidAmount,
          status: newStatus,
        },
        include: { payments: true },
      });
    });

    return NextResponse.json({ success: true, invoice: updatedInvoice });
  } catch (error) {
    console.error("Record payment error:", error);
    return NextResponse.json({ error: "Failed to record payment" }, { status: 500 });
  }
}
