import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/admin-auth";
import { buildPaginationMeta, parsePagination } from "@/lib/pagination";

const patchLeadSchema = z.object({
  id: z.string().min(1),
  leadStatus: z.enum(["VISITOR", "LEAD", "CONTACTED", "CONVERTED"]).optional(),
  notes: z.string().max(1000).optional().nullable(),
});

export async function GET(req: NextRequest) {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const { page, limit, skip } = parsePagination(searchParams, 100, 250);

  const [visitors, agg] = await Promise.all([
    prisma.visitorLead.findMany({
      orderBy: { lastSeenAt: "desc" },
      take: limit,
      skip,
    }),
    prisma.visitorLead.aggregate({
      _count: { id: true },
      _sum: { visitCount: true },
    }),
  ]);

  const totalLeads = visitors.filter(
    (v) => v.leadStatus !== "VISITOR" || Boolean(v.phone || v.email || v.name)
  ).length;
  const contactedOrConverted = visitors.filter(
    (v) => v.leadStatus === "CONTACTED" || v.leadStatus === "CONVERTED"
  ).length;

  return NextResponse.json({
    stats: {
      totalUniqueVisitors: agg._count.id,
      totalPageVisits: agg._sum.visitCount || 0,
      totalLeads,
      contactedOrConverted,
    },
    visitors,
    pagination: buildPaginationMeta(agg._count.id, page, limit),
  });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await req.json();
    const parsed = patchLeadSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 });

    const visitor = await prisma.visitorLead.update({
      where: { id: parsed.data.id },
      data: {
        ...(parsed.data.leadStatus !== undefined ? { leadStatus: parsed.data.leadStatus } : {}),
        ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes || null } : {}),
      },
    });

    return NextResponse.json({ visitor });
  } catch (error) {
    console.error("PATCH /api/admin/visitors error:", error);
    return NextResponse.json({ error: "Failed to update visitor lead" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  await prisma.visitorLead.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
