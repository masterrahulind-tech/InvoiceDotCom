import { NextResponse } from "next/server";
import { getActiveBusinessContext } from "@/lib/auth";
import { checkServiceAccess } from "@/lib/server-entitlements";
import { prisma } from "@/lib/prisma";
import { BulkItemImportSchema } from "@/lib/validators/item";

const MAX_BULK_ITEMS = 500;

export async function GET(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const access = await checkServiceAccess(ctx.activeProfileId, "inventory");
    if (!access.allowed) {
      return NextResponse.json(
        { error: `Inventory module is locked on your ${access.planName} plan.`, code: "SERVICE_RESTRICTED" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const requestedBranchId = searchParams.get("branchId");
    let branchId: string | null = ctx.activeMember?.branchId ?? null;

    if (requestedBranchId) {
      const ownedBranch = await prisma.branch.findFirst({
        where: { id: requestedBranchId, businessProfileId: ctx.activeProfileId },
        select: { id: true },
      });
      if (!ownedBranch) {
        return NextResponse.json({ error: "Branch not found" }, { status: 404 });
      }
      branchId = ownedBranch.id;
    }

    const items = await prisma.item.findMany({
      where: {
        businessProfileId: ctx.activeProfileId,
        ...(branchId ? { branchId } : {}),
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(items);
  } catch (error) {
    console.error("GET /api/inventory error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await getActiveBusinessContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const access = await checkServiceAccess(ctx.activeProfileId, "inventory");
    if (!access.allowed) {
      return NextResponse.json(
        { error: `Inventory module is locked on your ${access.planName} plan.`, code: "SERVICE_RESTRICTED" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const isBulk = Array.isArray(body);
    const dataToValidate = isBulk ? body : [body];

    if (dataToValidate.length > MAX_BULK_ITEMS) {
      return NextResponse.json(
        { error: `Maximum ${MAX_BULK_ITEMS} items allowed per upload.` },
        { status: 400 }
      );
    }

    const validationResult = BulkItemImportSchema.safeParse(dataToValidate);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: "Invalid data", details: validationResult.error.format() },
        { status: 400 }
      );
    }

    const itemsToCreate = validationResult.data.map((item) => ({
      ...item,
      businessProfileId: ctx.activeProfileId,
      branchId: ctx.activeMember?.branchId ?? null,
    }));

    if (isBulk) {
      const result = await prisma.item.createMany({
        data: itemsToCreate,
        skipDuplicates: true,
      });
      return NextResponse.json({ success: true, count: result.count }, { status: 201 });
    }

    const createdItem = await prisma.item.create({
      data: itemsToCreate[0],
    });
    return NextResponse.json(createdItem, { status: 201 });
  } catch (error) {
    console.error("POST /api/inventory error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
