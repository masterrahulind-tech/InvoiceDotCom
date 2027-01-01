import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";
import { checkServiceAccess } from "@/lib/server-entitlements";

export async function GET(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const access = await checkServiceAccess(ctx.activeProfileId, "gst_reports");
    if (!access.allowed) {
      return NextResponse.json(
        { error: `GST Reports module is locked on your ${access.planName} plan.`, code: "SERVICE_RESTRICTED" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");

    const dateFilter: Prisma.DateTimeFilter = {};
    if (fromParam) {
      const fromDate = new Date(fromParam);
      if (!Number.isNaN(fromDate.getTime())) dateFilter.gte = fromDate;
    }
    if (toParam) {
      const toDate = new Date(toParam);
      if (!Number.isNaN(toDate.getTime())) dateFilter.lte = toDate;
    }

    const business = await prisma.businessProfile.findUnique({
      where: { id: ctx.activeProfileId },
    });
    if (!business) {
      return NextResponse.json({ error: "Business profile not found" }, { status: 404 });
    }

    // Only include finalized taxable INVOICE documents (exclude PROFORMA, QUOTATION, CHALLAN, draft, refunded)
    const [invoices, expenses] = await Promise.all([
      prisma.invoice.findMany({
        where: {
          businessProfileId: business.id,
          documentType: "INVOICE",
          status: { notIn: ["draft", "refunded"] },
          ...(Object.keys(dateFilter).length > 0 ? { createdAt: dateFilter } : {}),
        },
        include: {
          client: true,
          lineItems: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.expense.findMany({
        where: {
          businessProfileId: business.id,
          ...(Object.keys(dateFilter).length > 0 ? { date: dateFilter } : {}),
        },
      }),
    ]);

    const b2bInvoices = invoices.filter(
      (inv) => inv.client?.gstin && inv.client.gstin.trim().length > 0
    );
    const b2cInvoices = invoices.filter(
      (inv) => !inv.client?.gstin || inv.client.gstin.trim().length === 0
    );

    const b2bTaxable = b2bInvoices.reduce((acc, inv) => acc + inv.taxableAmount, 0);
    const b2bTax = b2bInvoices.reduce(
      (acc, inv) => acc + (inv.cgstAmount + inv.sgstAmount + inv.igstAmount),
      0
    );

    const b2cTaxable = b2cInvoices.reduce((acc, inv) => acc + inv.taxableAmount, 0);
    const b2cTax = b2cInvoices.reduce(
      (acc, inv) => acc + (inv.cgstAmount + inv.sgstAmount + inv.igstAmount),
      0
    );

    const totalCgst = invoices.reduce((acc, inv) => acc + inv.cgstAmount, 0);
    const totalSgst = invoices.reduce((acc, inv) => acc + inv.sgstAmount, 0);
    const totalIgst = invoices.reduce((acc, inv) => acc + inv.igstAmount, 0);
    const totalOutputGst = totalCgst + totalSgst + totalIgst;

    const totalInputGst = expenses.reduce((acc, exp) => acc + exp.taxAmount, 0);
    const netGstLiability = Math.max(0, totalOutputGst - totalInputGst);

    const hsnMap: Record<
      string,
      {
        hsnCode: string;
        description: string;
        totalQty: number;
        taxableValue: number;
        cgst: number;
        sgst: number;
        igst: number;
        totalTax: number;
      }
    > = {};

    invoices.forEach((inv) => {
      inv.lineItems.forEach((item) => {
        const code = item.hsnCode || "UNSPECIFIED";
        if (!hsnMap[code]) {
          hsnMap[code] = {
            hsnCode: code,
            description: item.description,
            totalQty: 0,
            taxableValue: 0,
            cgst: 0,
            sgst: 0,
            igst: 0,
            totalTax: 0,
          };
        }
        hsnMap[code].totalQty += item.qty;
        hsnMap[code].taxableValue += item.amount;
        hsnMap[code].cgst += item.cgstAmount;
        hsnMap[code].sgst += item.sgstAmount;
        hsnMap[code].igst += item.igstAmount;
        hsnMap[code].totalTax += item.cgstAmount + item.sgstAmount + item.igstAmount;
      });
    });

    return NextResponse.json({
      businessGstin: business.gstin || "",
      businessName: business.businessName,
      stateCode: business.stateCode || "27",
      summary: {
        totalInvoicesCount: invoices.length,
        totalSalesTaxable: b2bTaxable + b2cTaxable,
        totalOutputGst,
        totalCgst,
        totalSgst,
        totalIgst,
        totalInputGst,
        netGstLiability,
        b2bCount: b2bInvoices.length,
        b2bTaxable,
        b2bTax,
        b2cCount: b2cInvoices.length,
        b2cTaxable,
        b2cTax,
      },
      b2bInvoices: b2bInvoices.map((inv) => ({
        id: inv.id,
        invoiceNo: inv.invoiceNo,
        date: inv.createdAt,
        clientName: inv.client.name,
        clientGstin: inv.client.gstin,
        taxableAmount: inv.taxableAmount,
        cgst: inv.cgstAmount,
        sgst: inv.sgstAmount,
        igst: inv.igstAmount,
        totalAmount: inv.totalAmount,
      })),
      hsnSummary: Object.values(hsnMap),
    });
  } catch (error) {
    console.error("GET /api/reports/gst error:", error);
    return NextResponse.json({ error: "Failed to generate GST report" }, { status: 500 });
  }
}
