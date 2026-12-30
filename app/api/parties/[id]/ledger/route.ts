import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";

const ledgerEntrySchema = z.object({
  type: z.enum(["GAVE", "GOT"]),
  amount: z.coerce.number().finite().positive("Amount must be greater than zero"),
  paymentMode: z.enum(["cash", "upi", "bank", "card", "cheque", "other"]).optional().default("cash"),
  notes: z.string().trim().max(500).optional().default(""),
  date: z.string().optional(),
});

interface StatementEntry {
  id: string;
  date: Date;
  type: string;
  title: string;
  amount: number;
  paymentMode: string;
  notes: string;
  invoiceId?: string | null;
}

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
    });

    if (!party) {
      return NextResponse.json({ error: "Party not found" }, { status: 404 });
    }

    const [invoices, transactions] = await Promise.all([
      prisma.invoice.findMany({
        where: {
          clientId: id,
          businessProfileId: ctx.activeProfileId,
          documentType: "INVOICE",
          status: { not: "draft" },
        },
        select: {
          id: true,
          invoiceNo: true,
          totalAmount: true,
          paidAmount: true,
          status: true,
          createdAt: true,
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.partyTransaction.findMany({
        where: {
          clientId: id,
          businessProfileId: ctx.activeProfileId,
          invoiceId: null,
        },
        orderBy: { date: "asc" },
      }),
    ]);

    const statement: StatementEntry[] = [];

    if (party.openingBalance > 0) {
      statement.push({
        id: "opening-bal",
        date: party.createdAt,
        type: party.balanceType === "receivable" ? "GAVE" : "GOT",
        title: "Opening Balance",
        amount: party.openingBalance,
        paymentMode: "N/A",
        notes: `Initial opening balance (${party.balanceType})`,
      });
    }

    invoices.forEach((inv) => {
      if (inv.status === "refunded") return;

      statement.push({
        id: `inv-${inv.id}`,
        date: inv.createdAt,
        type: "GAVE",
        title: `Invoice #${inv.invoiceNo}`,
        amount: inv.totalAmount,
        paymentMode: "Invoice",
        notes: `Status: ${inv.status.toUpperCase()}`,
        invoiceId: inv.id,
      });

      if (inv.paidAmount > 0) {
        statement.push({
          id: `inv-paid-${inv.id}`,
          date: inv.createdAt,
          type: "GOT",
          title: `Payment for Invoice #${inv.invoiceNo}`,
          amount: inv.paidAmount,
          paymentMode: "Payment",
          notes: "Settlement via invoice payment",
          invoiceId: inv.id,
        });
      }
    });

    transactions.forEach((tx) => {
      statement.push({
        id: tx.id,
        date: tx.date,
        type: tx.type,
        title: tx.type === "GAVE" ? "You Gave (Debit)" : "You Got (Credit)",
        amount: tx.amount,
        paymentMode: tx.paymentMode,
        notes: tx.notes || "",
        invoiceId: tx.invoiceId,
      });
    });

    statement.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    let runningBal = 0;
    const statementWithRunningBal = statement.map((entry) => {
      if (entry.type === "GAVE") {
        runningBal += entry.amount;
      } else {
        runningBal -= entry.amount;
      }
      return {
        ...entry,
        runningBalance: Math.abs(runningBal),
        balanceStatus: runningBal >= 0 ? "receivable" : "payable",
      };
    });

    return NextResponse.json({
      partyName: party.name,
      partyPhone: party.phone,
      statement: statementWithRunningBal,
      finalBalance: Math.abs(runningBal),
      finalStatus: runningBal >= 0 ? "receivable" : "payable",
    });
  } catch (error) {
    console.error("GET /api/parties/[id]/ledger error:", error);
    return NextResponse.json({ error: "Failed to fetch ledger statement" }, { status: 500 });
  }
}

export async function POST(
  req: Request,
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
      select: { id: true, businessProfileId: true },
    });

    if (!party) {
      return NextResponse.json({ error: "Party not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = ledgerEntrySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid ledger entry", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const parsedDate = parsed.data.date ? new Date(parsed.data.date) : new Date();
    if (Number.isNaN(parsedDate.getTime())) {
      return NextResponse.json({ error: "Invalid date" }, { status: 400 });
    }

    const transaction = await prisma.partyTransaction.create({
      data: {
        businessProfileId: party.businessProfileId,
        clientId: party.id,
        type: parsed.data.type,
        amount: parsed.data.amount,
        paymentMode: parsed.data.paymentMode,
        notes: parsed.data.notes,
        date: parsedDate,
      },
    });

    return NextResponse.json(transaction, { status: 201 });
  } catch (error) {
    console.error("POST /api/parties/[id]/ledger error:", error);
    return NextResponse.json({ error: "Failed to record ledger entry" }, { status: 500 });
  }
}
