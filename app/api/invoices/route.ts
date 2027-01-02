import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";
import { invoiceCreateSchema } from "@/lib/validators/invoice";
import { computeInvoiceTotals } from "@/lib/invoice-tax";
import { FREE_TRIAL_DAYS, resolveTenantQuotas, resolveTenantServices } from "@/lib/entitlements";
import { buildPaginationMeta, parsePagination } from "@/lib/pagination";
import { cacheDel } from "@/lib/redis";

// GET — list all invoices with GST & Client details
export async function GET(request: NextRequest) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const clientId = searchParams.get("clientId");
    const status = searchParams.get("status");
    const requestedProfileId = searchParams.get("businessProfileId");
    const businessProfileId = requestedProfileId || ctx.activeProfileId;

    if (!ctx.businessProfileIds.includes(businessProfileId)) {
      return NextResponse.json(
        { error: "Unauthorized access to another business profile" },
        { status: 403 }
      );
    }

    const { page, limit, skip } = parsePagination(searchParams, 50, 200);

    const where: Prisma.InvoiceWhereInput = { businessProfileId };
    if (clientId) where.clientId = clientId;
    if (status) where.status = status;

    const [invoices, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        include: {
          client: true,
          businessProfile: true,
          lineItems: true,
          payments: true,
        },
        orderBy: { createdAt: "desc" },
        take: limit,
        skip,
      }),
      prisma.invoice.count({ where }),
    ]);

    return NextResponse.json({
      invoices,
      pagination: buildPaginationMeta(total, page, limit),
    });
  } catch (error) {
    console.error("Fetch invoices error:", error);
    return NextResponse.json({ error: "Failed to fetch invoices" }, { status: 500 });
  }
}

// POST — create new invoice with GST tax breakdown and tenant-scoped stock deduction
export async function POST(request: NextRequest) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = invoiceCreateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid invoice data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const {
      businessProfileId: requestedProfileId,
      clientId,
      templateId,
      invoiceNo: inputInvoiceNo,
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
      documentType = "INVOICE",
      lineItems,
      customFields = [],
      paidAmount: rawPaidAmount = 0,
    } = parsed.data;

    const paidAmount = Math.max(0, Number.isFinite(rawPaidAmount) ? rawPaidAmount : 0);
    const businessProfileId = requestedProfileId || ctx.activeProfileId;

    if (!ctx.businessProfileIds.includes(businessProfileId)) {
      return NextResponse.json(
        { error: "Unauthorized access to another business profile" },
        { status: 403 }
      );
    }

    const [businessProfile, client] = await Promise.all([
      prisma.businessProfile.findUnique({ where: { id: businessProfileId } }),
      prisma.client.findFirst({ where: { id: clientId, businessProfileId } }),
    ]);

    if (!businessProfile) {
      return NextResponse.json({ error: "Business profile not found" }, { status: 404 });
    }

    if (!client) {
      return NextResponse.json({ error: "Client/Party not found" }, { status: 404 });
    }

    // Verify all referenced inventory items belong to this business profile
    const itemIds = lineItems
      .map((item) => item.itemId)
      .filter((id): id is string => Boolean(id));
    if (itemIds.length > 0) {
      const ownedItems = await prisma.item.findMany({
        where: { id: { in: itemIds }, businessProfileId },
        select: { id: true },
      });
      const ownedSet = new Set(ownedItems.map((i) => i.id));
      const unauthorizedItem = itemIds.find((id) => !ownedSet.has(id));
      if (unauthorizedItem) {
        return NextResponse.json(
          { error: "One or more line items reference an invalid inventory item." },
          { status: 400 }
        );
      }
    }

    // Enforce plan entitlements, 1-month free plan expiry & monthly/yearly invoice limits
    const [profileRow, sub] = await Promise.all([
      prisma.businessProfile.findUnique({
        where: { id: businessProfileId },
        select: { createdAt: true },
      }),
      prisma.tenantSubscription.findUnique({
        where: { businessProfileId },
        include: { plan: true },
      }),
    ]);

    const now = new Date();
    const isFreePlan = !sub || (sub.plan?.priceMonthly ?? 0) === 0;
    const defaultFreeEnd = profileRow?.createdAt
      ? new Date(profileRow.createdAt.getTime() + FREE_TRIAL_DAYS * 24 * 60 * 60 * 1000)
      : null;
    const effectiveEnd = isFreePlan
      ? sub?.currentPeriodEnd || defaultFreeEnd
      : sub?.currentPeriodEnd || null;

    const services = resolveTenantServices({
      planServiceKeys: sub?.plan?.serviceKeys,
      customServices: sub?.customServices,
      restrictedServices: sub?.restrictedServices,
      subscriptionStatus: sub?.status,
      isFreePlan,
      trialEndsAt: effectiveEnd,
      now,
    });

    if (services.isTrialExpired || services.isSuspended) {
      return NextResponse.json(
        {
          error: services.isTrialExpired
            ? "Your 1-month Free Plan has expired. Please upgrade your subscription to continue creating invoices."
            : "Your subscription is paused. Please renew or upgrade to continue.",
          code: "SUBSCRIPTION_EXPIRED",
        },
        { status: 403 }
      );
    }

    if (!services.activeServices.includes("gst_invoicing")) {
      return NextResponse.json(
        {
          error: "GST Invoicing is restricted on your current plan. Upgrade to unlock.",
          code: "MODULE_RESTRICTED",
        },
        { status: 403 }
      );
    }

    if (sub) {
      const quotas = resolveTenantQuotas({
        planInvoiceLimitMonthly: sub.plan?.invoiceLimitMonthly,
        planInvoiceLimitYearly: sub.plan?.invoiceLimitYearly,
        planMaxUsers: sub.plan?.maxUsers,
        customInvoiceLimitMonthly: sub.customInvoiceLimitMonthly,
        customInvoiceLimitYearly: sub.customInvoiceLimitYearly,
        customMaxUsers: sub.customMaxUsers,
      });
      if (quotas.invoiceLimitMonthly > 0) {
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const usedMonth = await prisma.invoice.count({
          where: { businessProfileId, createdAt: { gte: monthStart } },
        });
        if (usedMonth >= quotas.invoiceLimitMonthly) {
          return NextResponse.json(
            {
              error: `Monthly invoice limit (${quotas.invoiceLimitMonthly}) reached on your ${sub.plan?.name || "current"} plan. Upgrade to generate more invoices.`,
              code: "INVOICE_QUOTA_EXCEEDED",
            },
            { status: 403 }
          );
        }
      }
      if (quotas.invoiceLimitYearly > 0) {
        const yearStart = new Date(now.getFullYear(), 0, 1);
        const usedYear = await prisma.invoice.count({
          where: { businessProfileId, createdAt: { gte: yearStart } },
        });
        if (usedYear >= quotas.invoiceLimitYearly) {
          return NextResponse.json(
            {
              error: `Yearly invoice limit (${quotas.invoiceLimitYearly}) reached on your ${sub.plan?.name || "current"} plan. Upgrade to continue.`,
              code: "INVOICE_QUOTA_EXCEEDED",
            },
            { status: 403 }
          );
        }
      }
    }

    let finalInvoiceNo = inputInvoiceNo;
    if (!finalInvoiceNo) {
      const count = await prisma.invoice.count({ where: { businessProfileId } });
      const seq = (count + 1).toString().padStart(3, "0");
      finalInvoiceNo = `INV-${new Date().getFullYear()}-${seq}`;
    }

    const hasGst = Boolean(businessProfile.gstin);
    const supplierStateCode = businessProfile.stateCode || "27";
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

    const resolvedStatus =
      !status || status === "pending"
        ? paidAmount >= grandTotal
          ? "paid"
          : paidAmount > 0
          ? "partially_paid"
          : "pending"
        : status;

    const parsedDueDate = dueDate ? new Date(dueDate) : null;
    if (parsedDueDate && Number.isNaN(parsedDueDate.getTime())) {
      return NextResponse.json({ error: "Invalid due date" }, { status: 400 });
    }

    const invoice = await prisma.$transaction(async (tx) => {
      const createdInvoice = await tx.invoice.create({
        data: {
          invoiceNo: finalInvoiceNo,
          businessProfileId,
          clientId,
          templateId: templateId || null,
          documentType,
          billingType: billingType || "B2B",
          placeOfSupply: placeOfSupplyCode,
          status: resolvedStatus,
          taxableAmount: totalTaxableAmount,
          discountAmount: totalDiscountAmount,
          cgstAmount: totalCgstAmount,
          sgstAmount: totalSgstAmount,
          igstAmount: totalIgstAmount,
          totalAmount: grandTotal,
          paidAmount,
          currency: currency || "INR",
          dueDate: parsedDueDate,
          notes,
          terms: terms || "Payment due within 15 days of invoice date.",
          vehicleNo,
          ewayBillNo,
          transportMode: transportMode || "road",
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
          client: true,
          businessProfile: true,
        },
      });

      // Deduct stock ONLY for INVOICE documents and strictly within businessProfileId
      if (documentType === "INVOICE") {
        const stockItems = computedLineItems.filter((item) => Boolean(item.itemId));
        if (stockItems.length > 0) {
          await Promise.all([
            ...stockItems.map((item) =>
              tx.item.updateMany({
                where: { id: item.itemId as string, businessProfileId },
                data: { stockQty: { decrement: item.qty } },
              })
            ),
            tx.stockMovement.createMany({
              data: stockItems.map((item) => ({
                itemId: item.itemId as string,
                changeQty: -item.qty,
                movementType: "sale",
                referenceId: createdInvoice.id,
                notes: `Sale in Invoice #${finalInvoiceNo}`,
              })),
            }),
          ]);
        }
      }

      return createdInvoice;
    });

    await cacheDel(`dashboard:${businessProfileId}`);
    return NextResponse.json({ invoice }, { status: 201 });
  } catch (error) {
    console.error("Create invoice error:", error);
    return NextResponse.json({ error: "Failed to create invoice" }, { status: 500 });
  }
}
