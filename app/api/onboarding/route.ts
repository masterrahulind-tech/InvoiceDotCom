import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const onboardingSchema = z.object({
  country: z.string().trim().min(2).max(80).default("India"),
  entityType: z.enum(["individual", "registered"]).default("registered"),
  businessType: z.string().trim().min(1).max(60).default("retail"),
  orgInfo: z.object({
    name: z.string().trim().min(2, "Business name is required").max(200),
    gstin: z.string().trim().max(20).optional().nullable(),
    currency: z.string().trim().min(3).max(5).default("INR"),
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

    const { country, entityType, businessType, orgInfo, planId } = parsed.data;
    const requestedPaidPlan = planId === "pro";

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

    const businessProfile = await prisma.businessProfile.create({
      data: {
        userId: user.id,
        businessName: orgInfo.name,
        businessType: entityType,
        vertical: businessType,
        gstin: orgInfo.gstin ? orgInfo.gstin.toUpperCase() : null,
        country,
        currency: orgInfo.currency,
        isVerified: false, // Must be verified via admin review or verified check
        members: {
          create: {
            userId: user.id,
            role: "OWNER",
          },
        },
        branches: {
          create: {
            name: "Head Office",
            isMain: true,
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

    return NextResponse.json({
      success: true,
      businessProfileId: businessProfile.id,
      ...(requestedPaidPlan
        ? {
            planNotice:
              "Workspace provisioned on the Free plan. Paid upgrade requires payment verification.",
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
