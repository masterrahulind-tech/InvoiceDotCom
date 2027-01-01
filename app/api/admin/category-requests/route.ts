import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/admin-auth";

const reviewSchema = z.object({
  id: z.string().min(1),
  decision: z.enum(["APPROVED", "REJECTED"]),
});

export async function GET() {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const requests = await prisma.categoryChangeRequest.findMany({
    include: {
      businessProfile: {
        select: {
          id: true,
          businessName: true,
          vertical: true,
          user: { select: { name: true, email: true, phone: true } },
        },
      },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
  });

  return NextResponse.json({ requests });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid review payload" }, { status: 400 });
    }

    const existing = await prisma.categoryChangeRequest.findUnique({
      where: { id: parsed.data.id },
      include: { businessProfile: { select: { id: true, businessName: true } } },
    });
    if (!existing) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }
    if (existing.status !== "PENDING") {
      return NextResponse.json({ error: "Request already reviewed" }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const reqRow = await tx.categoryChangeRequest.update({
        where: { id: existing.id },
        data: {
          status: parsed.data.decision,
          reviewedBy: admin.id,
          reviewedAt: new Date(),
        },
      });

      if (parsed.data.decision === "APPROVED") {
        await tx.businessProfile.update({
          where: { id: existing.businessProfileId },
          data: {
            vertical: existing.requestedVertical,
            businessType: existing.requestedVertical,
          },
        });
      }

      await tx.systemNotification.create({
        data: {
          title:
            parsed.data.decision === "APPROVED"
              ? "Business Category Updated"
              : "Category Change Request Declined",
          message:
            parsed.data.decision === "APPROVED"
              ? `Your business category has been updated to ${existing.requestedVertical} by Super Admin.`
              : `Your request to switch from ${existing.currentVertical} to ${existing.requestedVertical} was declined.`,
          type: parsed.data.decision === "APPROVED" ? "UPDATE" : "INFO",
          targetVertical: "ALL",
          targetProfileId: existing.businessProfileId,
          createdById: admin.id,
        },
      });

      return reqRow;
    });

    return NextResponse.json({ request: updated });
  } catch (error) {
    console.error("PATCH /api/admin/category-requests error:", error);
    return NextResponse.json({ error: "Failed to review request" }, { status: 500 });
  }
}
