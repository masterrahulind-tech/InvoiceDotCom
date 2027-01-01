import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext, hasActiveRole } from "@/lib/auth";

const createBranchSchema = z.object({
  name: z.string().trim().min(2, "Branch name must be at least 2 characters").max(120),
  address: z.string().trim().max(300).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  gstin: z.string().trim().max(20).optional().nullable(),
});

const updateBranchSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2, "Branch name must be at least 2 characters").max(120).optional(),
  address: z.string().trim().max(300).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  gstin: z.string().trim().max(20).optional().nullable(),
});

export async function GET() {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const branches = await prisma.branch.findMany({
      where: { businessProfileId: ctx.activeProfileId },
      orderBy: [{ isMain: "desc" }, { createdAt: "asc" }],
    });

    return NextResponse.json({ branches });
  } catch (error) {
    console.error("GET /api/settings/branches error:", error);
    return NextResponse.json({ error: "Failed to load branches" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasActiveRole(ctx, ["OWNER", "MANAGER"])) {
      return NextResponse.json({ error: "Only owners or managers can add branches" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = createBranchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid branch details" },
        { status: 400 }
      );
    }

    const branch = await prisma.branch.create({
      data: {
        businessProfileId: ctx.activeProfileId,
        name: parsed.data.name,
        address: parsed.data.address || null,
        phone: parsed.data.phone || null,
        gstin: parsed.data.gstin ? parsed.data.gstin.toUpperCase() : null,
        isMain: false,
      },
    });

    return NextResponse.json({ branch }, { status: 201 });
  } catch (error) {
    console.error("POST /api/settings/branches error:", error);
    return NextResponse.json({ error: "Failed to create branch" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasActiveRole(ctx, ["OWNER", "MANAGER"])) {
      return NextResponse.json({ error: "Only owners or managers can update branches" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = updateBranchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid branch update" },
        { status: 400 }
      );
    }

    const existing = await prisma.branch.findFirst({
      where: { id: parsed.data.id, businessProfileId: ctx.activeProfileId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Branch not found" }, { status: 404 });
    }

    const branch = await prisma.branch.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.address !== undefined ? { address: parsed.data.address || null } : {}),
        ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone || null } : {}),
        ...(parsed.data.gstin !== undefined
          ? { gstin: parsed.data.gstin ? parsed.data.gstin.toUpperCase() : null }
          : {}),
      },
    });

    return NextResponse.json({ branch });
  } catch (error) {
    console.error("PATCH /api/settings/branches error:", error);
    return NextResponse.json({ error: "Failed to update branch" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasActiveRole(ctx, ["OWNER", "MANAGER"])) {
      return NextResponse.json({ error: "Only owners or managers can delete branches" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Branch ID required" }, { status: 400 });

    const existing = await prisma.branch.findFirst({
      where: { id, businessProfileId: ctx.activeProfileId },
    });
    if (!existing) return NextResponse.json({ error: "Branch not found" }, { status: 404 });
    if (existing.isMain) {
      return NextResponse.json({ error: "Main branch cannot be deleted" }, { status: 400 });
    }

    await prisma.branch.delete({ where: { id: existing.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/settings/branches error:", error);
    return NextResponse.json({ error: "Failed to delete branch" }, { status: 500 });
  }
}
