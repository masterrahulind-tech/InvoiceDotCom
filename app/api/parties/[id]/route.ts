import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";

const updatePartySchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  partyType: z.enum(["customer", "supplier"]).optional(),
  phone: z.string().trim().max(30).optional().nullable(),
  email: z.string().trim().email("Invalid email").optional().or(z.literal("")).nullable(),
  address: z.string().trim().max(500).optional().nullable(),
  gstin: z.string().trim().max(20).optional().nullable(),
  stateCode: z.string().trim().max(10).optional().nullable(),
  openingBalance: z.coerce.number().finite().min(0).optional(),
  balanceType: z.enum(["receivable", "payable"]).optional(),
  creditLimit: z.coerce.number().finite().min(0).optional().nullable(),
});

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const party = await prisma.client.findFirst({
      where: { id, businessProfileId: ctx.activeProfileId },
      include: {
        invoices: {
          orderBy: { createdAt: "desc" },
          take: 10,
        },
        partyTransactions: {
          orderBy: { date: "desc" },
          take: 20,
        },
      },
    });

    if (!party) {
      return NextResponse.json({ error: "Party not found" }, { status: 404 });
    }

    // Compute accurate balance across ALL invoices and manual transactions (not truncated)
    const [allInvoices, allManualTxns] = await Promise.all([
      prisma.invoice.findMany({
        where: {
          clientId: id,
          businessProfileId: ctx.activeProfileId,
          documentType: "INVOICE",
          status: { notIn: ["refunded", "draft"] },
        },
        select: { totalAmount: true, paidAmount: true },
      }),
      prisma.partyTransaction.findMany({
        where: {
          clientId: id,
          businessProfileId: ctx.activeProfileId,
          invoiceId: null,
        },
        select: { type: true, amount: true },
      }),
    ]);

    let netBalance = party.openingBalance * (party.balanceType === "receivable" ? 1 : -1);

    allInvoices.forEach((inv) => {
      netBalance += inv.totalAmount - inv.paidAmount;
    });

    allManualTxns.forEach((tx) => {
      if (tx.type === "GAVE") {
        netBalance += tx.amount;
      } else if (tx.type === "GOT") {
        netBalance -= tx.amount;
      }
    });

    return NextResponse.json({
      ...party,
      calculatedBalance: Math.abs(netBalance),
      balanceStatus: netBalance >= 0 ? "receivable" : "payable",
    });
  } catch (error) {
    console.error("GET /api/parties/[id] error:", error);
    return NextResponse.json({ error: "Failed to fetch party" }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const existing = await prisma.client.findFirst({
      where: { id, businessProfileId: ctx.activeProfileId },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Party not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = updatePartySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid party data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const party = await prisma.client.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.partyType !== undefined ? { partyType: data.partyType } : {}),
        ...(data.phone !== undefined ? { phone: data.phone || null } : {}),
        ...(data.email !== undefined ? { email: data.email || null } : {}),
        ...(data.address !== undefined ? { address: data.address || null } : {}),
        ...(data.gstin !== undefined ? { gstin: data.gstin ? data.gstin.toUpperCase() : null } : {}),
        ...(data.stateCode !== undefined ? { stateCode: data.stateCode || null } : {}),
        ...(data.openingBalance !== undefined ? { openingBalance: data.openingBalance } : {}),
        ...(data.balanceType !== undefined ? { balanceType: data.balanceType } : {}),
        ...(data.creditLimit !== undefined ? { creditLimit: data.creditLimit } : {}),
      },
    });

    return NextResponse.json(party);
  } catch (error) {
    console.error("PUT /api/parties/[id] error:", error);
    return NextResponse.json({ error: "Failed to update party" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const existing = await prisma.client.findFirst({
      where: { id, businessProfileId: ctx.activeProfileId },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Party not found" }, { status: 404 });
    }

    await prisma.client.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/parties/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete party" }, { status: 500 });
  }
}
