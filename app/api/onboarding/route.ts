import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const onboardingSchema = z.object({
  country: z.string().trim().min(2).max(80).default("India"),
  entityType: z.string().trim().min(2).max(60).default("proprietorship"),
  gstStatus: z
    .enum(["registered", "unregistered", "composition"])
    .optional()
    .default("registered"),
  businessType: z.string().trim().min(1).max(60).default("retail"),
  orgInfo: z.object({
    name: z.string().trim().min(2, "Business name must be at least 2 characters").max(200),
    gstin: z.string().trim().max(20).optional().nullable(),
    pan: z.string().trim().max(15).optional().nullable(),
    stateCode: z.string().trim().max(5).optional().nullable(),
    address: z.string().trim().max(500).optional().nullable(),
    upiId: z.string().trim().max(120).optional().nullable(),
    currency: z.string().trim().min(3).max(5).default("INR"),
    taxSystem: z.string().trim().min(2).max(30).optional().default("GST"),
    timeZone: z.string().trim().min(2).max(60).optional().default("Asia/Kolkata"),
    language: z.string().trim().min(2).max(40).optional().default("English"),
  }),
  // Paid plans must NOT be self-activated without verified payment
  planId: z.string().trim().optional().default("free"),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized. Please authenticate first." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parsed = onboardingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid onboarding details", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { country, entityType, gstStatus, businessType, orgInfo, planId } = parsed.data;
    const requestedPaidPlan = planId === "pro";

    const cleanGstin =
      gstStatus !== "unregistered" && orgInfo.gstin
        ? orgInfo.gstin.toUpperCase()
        : null;
    const cleanPan = orgInfo.pan ? orgInfo.pan.toUpperCase() : null;
    const cleanUpi = orgInfo.upiId ? orgInfo.upiId.trim() : null;

    if (cleanUpi && !/^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/.test(cleanUpi)) {
      return NextResponse.json(
        { error: "Please enter a valid UPI ID (for example: business@okaxis)." },
        { status: 400 }
      );
    }

    // Always provision Free plan during self-serve onboarding until payment is verified
    let freePlan = await prisma.subscriptionPlan.findFirst({
      where: { name: "Free" },
    });
    if (!freePlan) {
      freePlan = await prisma.subscriptionPlan.create({
        data: {
          name: "Free",
          priceMonthly: 0,
          priceYearly: 0,
          features: JSON.stringify(["Unlimited Invoices", "Basic Reporting"]),
        },
      });
    }

    const businessProfile = await prisma.$transaction(async (tx) => {
      const created = await tx.businessProfile.create({
        data: {
          userId: user.id,
          businessName: orgInfo.name,
          businessType: entityType,
          vertical: businessType,
          gstin: cleanGstin,
          pan: cleanPan,
          stateCode: orgInfo.stateCode || "27",
          address: orgInfo.address || null,
          upiId: cleanUpi,
          country,
          currency: orgInfo.currency,
          taxSystem: orgInfo.taxSystem,
          timeZone: orgInfo.timeZone,
          language: orgInfo.language,
          isVerified: false,
          members: {
            create: {
              userId: user.id,
              role: "OWNER",
              status: "ACTIVE",
            },
          },
          branches: {
            create: {
              name: "Head Office",
              isMain: true,
              address: orgInfo.address || null,
              gstin: cleanGstin,
            },
          },
          subscription: {
            create: {
              planId: freePlan.id,
              status: "active",
            },
          },
        },
      });

      if (cleanUpi) {
        await tx.paymentMethod.create({
          data: {
            businessProfileId: created.id,
            type: "UPI",
            value: cleanUpi,
            isDefault: true,
          },
        });
      }

      return created;
    });

    return NextResponse.json({
      success: true,
      businessProfileId: businessProfile.id,
      ...(requestedPaidPlan
        ? {
            planNotice:
              "Workspace provisioned on the Starter (Free) plan. Paid upgrade requires billing setup.",
          }
        : {}),
    });
  } catch (error) {
    console.error("Workspace Provisioning Error:", error);
    return NextResponse.json(
      { error: "Failed to provision workspace" },
      { status: 500 }
    );
  }
}
