import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";
import { checkServiceAccess } from "@/lib/server-entitlements";

const createPartySchema = z.object({
  name: z.string().trim().min(1, "Party name is required").max(200),
  partyType: z.enum(["customer", "supplier"]).optional().default("customer"),
  phone: z.string().trim().max(30).optional().nullable(),
  email: z.string().trim().email("Invalid email").optional().or(z.literal("")).nullable(),
  address: z.string().trim().max(500).optional().nullable(),
  gstin: z.string().trim().max(20).optional().nullable(),
  stateCode: z.string().trim().max(10).optional().nullable(),
  openingBalance: z.coerce.number().finite().min(0).optional().default(0),
  balanceType: z.enum(["receivable", "payable"]).optional().default("receivable"),
  creditLimit: z.coerce.number().finite().min(0).optional().nullable(),
});

export async function GET(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const access = await checkServiceAccess(ctx.activeProfileId, "parties_ledger");
    if (!access.allowed) {
      return NextResponse.json(
        { error: `Parties & Ledger module is locked on your ${access.planName} plan.`, code: "SERVICE_RESTRICTED" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const search = (searchParams.get("search") || "").trim();
    const partyType = (searchParams.get("type") || "").trim();

    const parties = await prisma.client.findMany({
      where: {
        businessProfileId: ctx.activeProfileId,
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { phone: { contains: search, mode: "insensitive" } },
                { gstin: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
        ...(partyType === "customer" || partyType === "supplier" ? { partyType } : {}),
      },
      include: {
        partyTransactions: {
          where: { invoiceId: null },
        },
        invoices: {
          select: {
            id: true,
            totalAmount: true,
            paidAmount: true,
            status: true,
            documentType: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    let totalReceivable = 0;
    let totalPayable = 0;

    const partiesWithBalance = parties.map((party) => {
      let netBalance = party.openingBalance * (party.balanceType === "receivable" ? 1 : -1);

      party.invoices.forEach((inv) => {
        if (inv.status !== "refunded" && inv.status !== "draft" && inv.documentType === "INVOICE") {
          netBalance += inv.totalAmount - inv.paidAmount;
        }
      });

      party.partyTransactions.forEach((tx) => {
        if (tx.type === "GAVE") {
          netBalance += tx.amount;
        } else if (tx.type === "GOT") {
          netBalance -= tx.amount;
        }
      });

      if (netBalance > 0) {
        totalReceivable += netBalance;
      } else if (netBalance < 0) {
        totalPayable += Math.abs(netBalance);
      }

      return {
        ...party,
        calculatedBalance: Math.abs(netBalance),
        balanceStatus: netBalance >= 0 ? "receivable" : "payable",
      };
    });

    return NextResponse.json({
      parties: partiesWithBalance,
      summary: {
        totalPartiesCount: parties.length,
        totalReceivable,
        totalPayable,
        netBalance: totalReceivable - totalPayable,
      },
    });
  } catch (error) {
    console.error("GET /api/parties error:", error);
    return NextResponse.json({ error: "Failed to fetch parties" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const access = await checkServiceAccess(ctx.activeProfileId, "parties_ledger");
    if (!access.allowed) {
      return NextResponse.json(
        { error: `Parties & Ledger module is locked on your ${access.planName} plan.`, code: "SERVICE_RESTRICTED" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = createPartySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid party data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const normalizedGstin = data.gstin ? data.gstin.toUpperCase() : null;

    const existingParty = await prisma.client.findFirst({
      where: {
        businessProfileId: ctx.activeProfileId,
        name: { equals: data.name, mode: "insensitive" },
        partyType: data.partyType,
        gstin: normalizedGstin ? { not: null } : null,
      },
    });

    if (existingParty) {
      const category = normalizedGstin ? "B2B (Registered)" : "B2C (Unregistered)";
      return NextResponse.json(
        { error: `A ${category} ${data.partyType} named "${data.name}" already exists.` },
        { status: 409 }
      );
    }

    const party = await prisma.client.create({
      data: {
        businessProfileId: ctx.activeProfileId,
        name: data.name,
        partyType: data.partyType,
        phone: data.phone || null,
        email: data.email || null,
        address: data.address || null,
        gstin: normalizedGstin,
        stateCode: data.stateCode || ctx.ownedProfile?.stateCode || "27",
        openingBalance: data.openingBalance,
        balanceType: data.balanceType,
        creditLimit: data.creditLimit ?? null,
      },
    });

    return NextResponse.json(party, { status: 201 });
  } catch (error) {
    console.error("POST /api/parties error:", error);
    return NextResponse.json({ error: "Failed to create party" }, { status: 500 });
  }
}
