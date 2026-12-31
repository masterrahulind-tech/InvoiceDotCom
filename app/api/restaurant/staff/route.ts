import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext, hasActiveRole } from "@/lib/auth";

const createOutletSchema = z.object({
  kind: z.literal("outlet"),
  name: z.string().trim().min(2).max(120),
  address: z.string().trim().max(300).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  gstin: z.string().trim().max(20).optional().nullable(),
});

const inviteStaffSchema = z.object({
  kind: z.literal("staff"),
  name: z.string().trim().min(2).max(120),
  identifier: z.string().trim().min(5).max(160),
  role: z.enum(["MANAGER", "CASHIER", "WAITER", "KITCHEN", "STAFF"]).default("STAFF"),
  branchId: z.string().optional().nullable(),
});

const updateStaffSchema = z.object({
  id: z.string().min(1),
  role: z.enum(["OWNER", "MANAGER", "CASHIER", "WAITER", "KITCHEN", "STAFF"]).optional(),
  status: z.enum(["ACTIVE", "SUSPENDED", "INVITED"]).optional(),
  branchId: z.string().nullable().optional(),
});

export async function GET() {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasActiveRole(ctx, ["OWNER", "MANAGER"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [branches, members] = await Promise.all([
      prisma.branch.findMany({
        where: { businessProfileId: ctx.activeProfileId },
        orderBy: [{ isMain: "desc" }, { createdAt: "asc" }],
      }),
      prisma.businessMember.findMany({
        where: { businessProfileId: ctx.activeProfileId },
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
          branch: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "asc" },
      }),
    ]);

    return NextResponse.json({ branches, members });
  } catch (error) {
    console.error("GET /api/restaurant/staff error:", error);
    return NextResponse.json({ error: "Failed to load staff & outlets" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasActiveRole(ctx, ["OWNER", "MANAGER"])) {
      return NextResponse.json({ error: "Only owners or managers can manage outlets or staff" }, { status: 403 });
    }

    const body = await req.json();

    if (body?.kind === "outlet") {
      const parsed = createOutletSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid outlet details" }, { status: 400 });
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
    }

    const parsed = inviteStaffSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid staff details" }, { status: 400 });
    }

    const rawId = parsed.data.identifier.trim();
    const isEmail = rawId.includes("@");
    const identifier = isEmail ? rawId.toLowerCase() : rawId;

    let user = await prisma.user.findFirst({
      where: isEmail
        ? { email: { equals: identifier, mode: "insensitive" } }
        : { phone: identifier },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          name: parsed.data.name,
          email: isEmail ? identifier : null,
          phone: !isEmail ? identifier : null,
        },
      });
    }

    if (parsed.data.branchId) {
      const branch = await prisma.branch.findFirst({
        where: { id: parsed.data.branchId, businessProfileId: ctx.activeProfileId },
        select: { id: true },
      });
      if (!branch) return NextResponse.json({ error: "Outlet not found" }, { status: 404 });
    }

    const member = await prisma.businessMember.upsert({
      where: {
        userId_businessProfileId: {
          userId: user.id,
          businessProfileId: ctx.activeProfileId,
        },
      },
      update: {
        role: parsed.data.role,
        branchId: parsed.data.branchId || null,
        status: "ACTIVE",
      },
      create: {
        userId: user.id,
        businessProfileId: ctx.activeProfileId,
        role: parsed.data.role,
        branchId: parsed.data.branchId || null,
        status: "ACTIVE",
      },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        branch: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ member }, { status: 201 });
  } catch (error) {
    console.error("POST /api/restaurant/staff error:", error);
    return NextResponse.json({ error: "Failed to save outlet or staff" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasActiveRole(ctx, ["OWNER", "MANAGER"])) {
      return NextResponse.json({ error: "Only owners or managers can manage outlets or staff" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = updateStaffSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 });

    const existing = await prisma.businessMember.findFirst({
      where: { id: parsed.data.id, businessProfileId: ctx.activeProfileId },
    });
    if (!existing) return NextResponse.json({ error: "Staff member not found" }, { status: 404 });

    if (
      (existing.role === "OWNER" || parsed.data.role === "OWNER") &&
      ctx.activeRole !== "OWNER"
    ) {
      return NextResponse.json(
        { error: "Only the business owner can modify owner access" },
        { status: 403 }
      );
    }

    if (parsed.data.branchId) {
      const branch = await prisma.branch.findFirst({
        where: { id: parsed.data.branchId, businessProfileId: ctx.activeProfileId },
        select: { id: true },
      });
      if (!branch) return NextResponse.json({ error: "Outlet not found" }, { status: 404 });
    }

    const member = await prisma.businessMember.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.role !== undefined ? { role: parsed.data.role } : {}),
        ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
        ...(parsed.data.branchId !== undefined ? { branchId: parsed.data.branchId } : {}),
      },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        branch: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ member });
  } catch (error) {
    console.error("PATCH /api/restaurant/staff error:", error);
    return NextResponse.json({ error: "Failed to update staff" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasActiveRole(ctx, ["OWNER", "MANAGER"])) {
      return NextResponse.json({ error: "Only owners or managers can manage outlets or staff" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const kind = searchParams.get("kind");
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    if (kind === "outlet") {
      await prisma.branch.deleteMany({
        where: { id, businessProfileId: ctx.activeProfileId, isMain: false },
      });
    } else {
      await prisma.businessMember.deleteMany({
        where: { id, businessProfileId: ctx.activeProfileId, role: { not: "OWNER" } },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/restaurant/staff error:", error);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
