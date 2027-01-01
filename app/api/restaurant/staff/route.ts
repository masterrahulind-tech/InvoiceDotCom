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

const updateOutletSchema = z.object({
  kind: z.literal("outlet"),
  id: z.string().min(1),
  name: z.string().trim().min(2).max(120).optional(),
  address: z.string().trim().max(300).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  gstin: z.string().trim().max(20).optional().nullable(),
});

const inviteStaffSchema = z.object({
  kind: z.literal("staff").optional(),
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120),
  identifier: z.string().trim().max(160).optional().nullable(),
  email: z.string().trim().email("Invalid email address").max(160).optional().nullable().or(z.literal("")),
  phone: z.string().trim().max(30).optional().nullable().or(z.literal("")),
  role: z.enum(["MANAGER", "CASHIER", "WAITER", "KITCHEN", "STAFF"]).default("STAFF"),
  branchId: z.string().optional().nullable(),
});

const updateStaffSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120).optional(),
  email: z.string().trim().email("Invalid email address").max(160).optional().nullable().or(z.literal("")),
  phone: z.string().trim().max(30).optional().nullable().or(z.literal("")),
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
          user: { select: { id: true, name: true, email: true, phone: true, createdAt: true } },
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
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid staff details" },
        { status: 400 }
      );
    }

    let email: string | null = parsed.data.email ? parsed.data.email.trim().toLowerCase() : null;
    let phone: string | null = parsed.data.phone ? parsed.data.phone.trim() : null;

    if (!email && !phone && parsed.data.identifier) {
      const rawId = parsed.data.identifier.trim();
      if (rawId.includes("@")) {
        email = rawId.toLowerCase();
      } else if (rawId.length >= 5) {
        phone = rawId;
      }
    }

    if (!email && !phone) {
      return NextResponse.json(
        { error: "Please provide at least an email or mobile number" },
        { status: 400 }
      );
    }

    let user = await prisma.user.findFirst({
      where: {
        OR: [
          ...(email ? [{ email: { equals: email, mode: "insensitive" as const } }] : []),
          ...(phone ? [{ phone }] : []),
        ],
      },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          name: parsed.data.name,
          email,
          phone,
        },
      });
    } else {
      // Update missing contact info if provided
      const userUpdates: { name?: string; email?: string | null; phone?: string | null } = {};
      if (parsed.data.name && user.name !== parsed.data.name) {
        userUpdates.name = parsed.data.name;
      }
      if (email && !user.email) {
        userUpdates.email = email;
      }
      if (phone && !user.phone) {
        userUpdates.phone = phone;
      }
      if (Object.keys(userUpdates).length > 0) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: userUpdates,
        });
      }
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
        user: { select: { id: true, name: true, email: true, phone: true, createdAt: true } },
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

    if (body?.kind === "outlet") {
      const parsedOutlet = updateOutletSchema.safeParse(body);
      if (!parsedOutlet.success) {
        return NextResponse.json({ error: "Invalid outlet update" }, { status: 400 });
      }
      const existingBranch = await prisma.branch.findFirst({
        where: { id: parsedOutlet.data.id, businessProfileId: ctx.activeProfileId },
      });
      if (!existingBranch) {
        return NextResponse.json({ error: "Outlet not found" }, { status: 404 });
      }
      const branch = await prisma.branch.update({
        where: { id: existingBranch.id },
        data: {
          ...(parsedOutlet.data.name !== undefined ? { name: parsedOutlet.data.name } : {}),
          ...(parsedOutlet.data.address !== undefined ? { address: parsedOutlet.data.address || null } : {}),
          ...(parsedOutlet.data.phone !== undefined ? { phone: parsedOutlet.data.phone || null } : {}),
          ...(parsedOutlet.data.gstin !== undefined
            ? { gstin: parsedOutlet.data.gstin ? parsedOutlet.data.gstin.toUpperCase() : null }
            : {}),
        },
      });
      return NextResponse.json({ branch });
    }

    const parsed = updateStaffSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid staff update" },
        { status: 400 }
      );
    }

    const existing = await prisma.businessMember.findFirst({
      where: { id: parsed.data.id, businessProfileId: ctx.activeProfileId },
      include: { user: { select: { id: true, email: true, phone: true } } },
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

    if (existing.role === "OWNER" && parsed.data.role && parsed.data.role !== "OWNER") {
      return NextResponse.json(
        { error: "Owner role cannot be downgraded here" },
        { status: 400 }
      );
    }

    if (parsed.data.branchId) {
      const branch = await prisma.branch.findFirst({
        where: { id: parsed.data.branchId, businessProfileId: ctx.activeProfileId },
        select: { id: true },
      });
      if (!branch) return NextResponse.json({ error: "Outlet not found" }, { status: 404 });
    }

    const normalizedEmail =
      parsed.data.email !== undefined
        ? parsed.data.email
          ? parsed.data.email.trim().toLowerCase()
          : null
        : undefined;
    const normalizedPhone =
      parsed.data.phone !== undefined
        ? parsed.data.phone
          ? parsed.data.phone.trim()
          : null
        : undefined;

    if (normalizedEmail !== undefined || normalizedPhone !== undefined) {
      const nextEmail = normalizedEmail !== undefined ? normalizedEmail : existing.user.email;
      const nextPhone = normalizedPhone !== undefined ? normalizedPhone : existing.user.phone;
      if (!nextEmail && !nextPhone) {
        return NextResponse.json(
          { error: "Staff member must have at least an email or mobile number" },
          { status: 400 }
        );
      }

      if (normalizedEmail) {
        const conflictEmail = await prisma.user.findFirst({
          where: {
            id: { not: existing.userId },
            email: { equals: normalizedEmail, mode: "insensitive" },
          },
          select: { id: true },
        });
        if (conflictEmail) {
          return NextResponse.json(
            { error: "This email is already used by another account" },
            { status: 409 }
          );
        }
      }

      if (normalizedPhone) {
        const conflictPhone = await prisma.user.findFirst({
          where: {
            id: { not: existing.userId },
            phone: normalizedPhone,
          },
          select: { id: true },
        });
        if (conflictPhone) {
          return NextResponse.json(
            { error: "This mobile number is already used by another account" },
            { status: 409 }
          );
        }
      }
    }

    const member = await prisma.$transaction(async (tx) => {
      if (
        parsed.data.name !== undefined ||
        normalizedEmail !== undefined ||
        normalizedPhone !== undefined
      ) {
        await tx.user.update({
          where: { id: existing.userId },
          data: {
            ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
            ...(normalizedEmail !== undefined ? { email: normalizedEmail } : {}),
            ...(normalizedPhone !== undefined ? { phone: normalizedPhone } : {}),
          },
        });
      }

      return tx.businessMember.update({
        where: { id: existing.id },
        data: {
          ...(parsed.data.role !== undefined ? { role: parsed.data.role } : {}),
          ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
          ...(parsed.data.branchId !== undefined ? { branchId: parsed.data.branchId } : {}),
        },
        include: {
          user: { select: { id: true, name: true, email: true, phone: true, createdAt: true } },
          branch: { select: { id: true, name: true } },
        },
      });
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
      const deleted = await prisma.branch.deleteMany({
        where: { id, businessProfileId: ctx.activeProfileId, isMain: false },
      });
      if (deleted.count === 0) {
        return NextResponse.json(
          { error: "Outlet not found or main outlet cannot be deleted" },
          { status: 400 }
        );
      }
    } else {
      const existing = await prisma.businessMember.findFirst({
        where: { id, businessProfileId: ctx.activeProfileId },
        select: { id: true, role: true },
      });
      if (!existing) {
        return NextResponse.json({ error: "Staff member not found" }, { status: 404 });
      }
      if (existing.role === "OWNER") {
        return NextResponse.json({ error: "Business owner cannot be deleted" }, { status: 403 });
      }
      await prisma.businessMember.delete({
        where: { id: existing.id },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/restaurant/staff error:", error);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
