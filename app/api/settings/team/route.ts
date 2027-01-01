import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveBusinessContext, hasActiveRole } from "@/lib/auth";

const TEAM_ROLES = ["MANAGER", "ACCOUNTANT", "CASHIER", "WAITER", "KITCHEN", "STAFF"] as const;
const ALL_ROLES = ["OWNER", ...TEAM_ROLES] as const;

const inviteMemberSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120),
  email: z.string().trim().email("Invalid email address").max(160).optional().nullable().or(z.literal("")),
  phone: z.string().trim().max(30).optional().nullable().or(z.literal("")),
  role: z.enum(TEAM_ROLES).default("STAFF"),
  branchId: z.string().optional().nullable(),
  status: z.enum(["ACTIVE", "INVITED"]).default("ACTIVE"),
});

const updateMemberSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120).optional(),
  email: z.string().trim().email("Invalid email address").max(160).optional().nullable().or(z.literal("")),
  phone: z.string().trim().max(30).optional().nullable().or(z.literal("")),
  role: z.enum(ALL_ROLES).optional(),
  status: z.enum(["ACTIVE", "SUSPENDED", "INVITED"]).optional(),
  branchId: z.string().nullable().optional(),
});

export async function GET() {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const [branches, members] = await Promise.all([
      prisma.branch.findMany({
        where: { businessProfileId: ctx.activeProfileId },
        select: { id: true, name: true, isMain: true },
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

    return NextResponse.json({ branches, members, activeRole: ctx.activeRole });
  } catch (error) {
    console.error("GET /api/settings/team error:", error);
    return NextResponse.json({ error: "Failed to load team members" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasActiveRole(ctx, ["OWNER", "MANAGER"])) {
      return NextResponse.json({ error: "Only owners or managers can invite team members" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = inviteMemberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid member details" },
        { status: 400 }
      );
    }

    const email = parsed.data.email ? parsed.data.email.trim().toLowerCase() : null;
    const phone = parsed.data.phone ? parsed.data.phone.trim() : null;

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
      const updates: { name?: string; email?: string | null; phone?: string | null } = {};
      if (parsed.data.name && user.name !== parsed.data.name) updates.name = parsed.data.name;
      if (email && !user.email) updates.email = email;
      if (phone && !user.phone) updates.phone = phone;
      if (Object.keys(updates).length > 0) {
        user = await prisma.user.update({ where: { id: user.id }, data: updates });
      }
    }

    if (parsed.data.branchId) {
      const branch = await prisma.branch.findFirst({
        where: { id: parsed.data.branchId, businessProfileId: ctx.activeProfileId },
        select: { id: true },
      });
      if (!branch) return NextResponse.json({ error: "Branch not found" }, { status: 404 });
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
        status: parsed.data.status,
      },
      create: {
        userId: user.id,
        businessProfileId: ctx.activeProfileId,
        role: parsed.data.role,
        branchId: parsed.data.branchId || null,
        status: parsed.data.status,
      },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, createdAt: true } },
        branch: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ member }, { status: 201 });
  } catch (error) {
    console.error("POST /api/settings/team error:", error);
    return NextResponse.json({ error: "Failed to invite team member" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasActiveRole(ctx, ["OWNER", "MANAGER"])) {
      return NextResponse.json({ error: "Only owners or managers can update team members" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = updateMemberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 }
      );
    }

    const existing = await prisma.businessMember.findFirst({
      where: { id: parsed.data.id, businessProfileId: ctx.activeProfileId },
      include: { user: { select: { id: true, email: true, phone: true } } },
    });
    if (!existing) return NextResponse.json({ error: "Team member not found" }, { status: 404 });

    if ((existing.role === "OWNER" || parsed.data.role === "OWNER") && ctx.activeRole !== "OWNER") {
      return NextResponse.json({ error: "Only the business owner can modify owner details" }, { status: 403 });
    }

    if (existing.role === "OWNER" && parsed.data.role && parsed.data.role !== "OWNER") {
      return NextResponse.json({ error: "Owner role cannot be downgraded here" }, { status: 400 });
    }

    if (parsed.data.branchId) {
      const branch = await prisma.branch.findFirst({
        where: { id: parsed.data.branchId, businessProfileId: ctx.activeProfileId },
        select: { id: true },
      });
      if (!branch) return NextResponse.json({ error: "Branch not found" }, { status: 404 });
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
          { error: "Member must have at least an email or mobile number" },
          { status: 400 }
        );
      }

      if (normalizedEmail) {
        const conflictEmail = await prisma.user.findFirst({
          where: { id: { not: existing.userId }, email: { equals: normalizedEmail, mode: "insensitive" } },
          select: { id: true },
        });
        if (conflictEmail) {
          return NextResponse.json({ error: "This email is already used by another account" }, { status: 409 });
        }
      }

      if (normalizedPhone) {
        const conflictPhone = await prisma.user.findFirst({
          where: { id: { not: existing.userId }, phone: normalizedPhone },
          select: { id: true },
        });
        if (conflictPhone) {
          return NextResponse.json({ error: "This phone number is already used by another account" }, { status: 409 });
        }
      }
    }

    const member = await prisma.$transaction(async (tx) => {
      if (parsed.data.name !== undefined || normalizedEmail !== undefined || normalizedPhone !== undefined) {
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
    console.error("PATCH /api/settings/team error:", error);
    return NextResponse.json({ error: "Failed to update team member" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasActiveRole(ctx, ["OWNER", "MANAGER"])) {
      return NextResponse.json({ error: "Only owners or managers can remove team members" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    const existing = await prisma.businessMember.findFirst({
      where: { id, businessProfileId: ctx.activeProfileId },
      select: { id: true, role: true },
    });
    if (!existing) return NextResponse.json({ error: "Team member not found" }, { status: 404 });
    if (existing.role === "OWNER") {
      return NextResponse.json({ error: "Business owner cannot be removed" }, { status: 403 });
    }

    await prisma.businessMember.delete({ where: { id: existing.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/settings/team error:", error);
    return NextResponse.json({ error: "Failed to remove team member" }, { status: 500 });
  }
}
