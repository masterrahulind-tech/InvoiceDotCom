import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";
import { clientSchema } from "@/lib/validators/client";
import { buildPaginationMeta, parsePagination } from "@/lib/pagination";

// GET — list all clients for the authenticated user's active business profiles
export async function GET(request: NextRequest) {
  const ctx = await getActiveBusinessContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const businessProfileId = searchParams.get("businessProfileId");
  const { page, limit, skip } = parsePagination(searchParams, 100, 300);

  const where =
    businessProfileId && ctx.businessProfileIds.includes(businessProfileId)
      ? { businessProfileId }
      : { businessProfileId: { in: ctx.businessProfileIds } };

  const [clients, total] = await Promise.all([
    prisma.client.findMany({
      where,
      orderBy: { name: "asc" },
      take: limit,
      skip,
    }),
    prisma.client.count({ where }),
  ]);

  return NextResponse.json({
    clients,
    pagination: buildPaginationMeta(total, page, limit),
  });
}

// POST — create a new client
export async function POST(request: NextRequest) {
  const ctx = await getActiveBusinessContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = clientSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid client data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    if (!ctx.businessProfileIds.includes(parsed.data.businessProfileId)) {
      return NextResponse.json(
        { error: "Business profile not found" },
        { status: 404 }
      );
    }

    const client = await prisma.client.create({
      data: {
        businessProfileId: parsed.data.businessProfileId,
        name: parsed.data.name,
        phone: parsed.data.phone || null,
        email: parsed.data.email || null,
        address: parsed.data.address || null,
      },
    });

    return NextResponse.json({ client }, { status: 201 });
  } catch (error) {
    console.error("Client creation error:", error);
    return NextResponse.json(
      { error: "Failed to create client" },
      { status: 500 }
    );
  }
}
