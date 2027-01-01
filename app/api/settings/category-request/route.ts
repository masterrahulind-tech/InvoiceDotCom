import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext } from "@/lib/auth";

const createRequestSchema = z.object({
  requestedVertical: z.string().trim().min(2).max(40),
  reason: z.string().trim().max(400).optional().nullable(),
});

export async function GET() {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const requests = await prisma.categoryChangeRequest.findMany({
      where: { businessProfileId: ctx.activeProfileId },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    return NextResponse.json({ requests });
  } catch (error) {
    console.error("GET /api/settings/category-request error:", error);
    return NextResponse.json({ error: "Failed to load category requests" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = createRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid category request" }, { status: 400 });
    }

    const profile = await prisma.businessProfile.findUnique({
      where: { id: ctx.activeProfileId },
      select: { id: true, vertical: true },
    });
    if (!profile) return NextResponse.json({ error: "Business not found" }, { status: 404 });

    if (profile.vertical === parsed.data.requestedVertical) {
      return NextResponse.json(
        { error: "Your business is already on this category" },
        { status: 400 }
      );
    }

    const pending = await prisma.categoryChangeRequest.findFirst({
      where: { businessProfileId: profile.id, status: "PENDING" },
    });
    if (pending) {
      return NextResponse.json(
        { error: "You already have a pending category change request" },
        { status: 409 }
      );
    }

    const request = await prisma.categoryChangeRequest.create({
      data: {
        businessProfileId: profile.id,
        currentVertical: profile.vertical,
        requestedVertical: parsed.data.requestedVertical,
        reason: parsed.data.reason || null,
        status: "PENDING",
      },
    });

    return NextResponse.json({ request }, { status: 201 });
  } catch (error) {
    console.error("POST /api/settings/category-request error:", error);
    return NextResponse.json({ error: "Failed to submit category request" }, { status: 500 });
  }
}
