import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { planMatchesCategory } from "@/lib/entitlements";
import {
  RestroDirectRegisterView,
  type PublicPlanOption,
} from "@/features/verticals/restaurant/components/RestroDirectRegisterView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "IDC Restaurant POS — Direct Registration & Plans",
  description:
    "Register your restaurant, cafe, QSR, or cloud kitchen directly on InvoiceDotCom (IDC) Restaurant OS with live POS, KOT, KDS, Loyalty & NFC Reviews.",
};

export default async function RestroDirectRegisterPage() {
  const [user, dbPlans] = await Promise.all([
    getCurrentUser(),
    prisma.subscriptionPlan.findMany({
      where: { active: true },
      orderBy: { priceMonthly: "asc" },
    }),
  ]);

  const matchedPlans = dbPlans.filter((p) => planMatchesCategory(p.businessCategory, "restaurant"));

  const plans: PublicPlanOption[] =
    matchedPlans.length > 0
      ? matchedPlans.map((p) => {
          let features: string[] = [];
          try {
            features = JSON.parse(p.features);
          } catch {
            features = ["POS Billing", "Tables & KOT", "Menu & Reports"];
          }
          return {
            id: p.id,
            name: p.name,
            priceMonthly: p.priceMonthly,
            priceYearly: p.priceYearly,
            durationDays: p.durationDays ?? 30,
            features: Array.isArray(features) ? features : [],
          };
        })
      : [
          {
            id: "free",
            name: "Starter Free",
            priceMonthly: 0,
            priceYearly: 0,
            features: ["POS Billing & Tables", "Menu & 1-Click Import", "Kitchen KOT Queue"],
          },
          {
            id: "pro",
            name: "Restaurant Pro",
            priceMonthly: 499,
            priceYearly: 4999,
            features: [
              "Multi-Outlet & Staff Roles",
              "Automatic Loyalty & Best Sellers",
              "NFC / QR Google Review Funnel",
              "Advanced Profit & Peak Hour Reports",
            ],
          },
        ];

  return (
    <RestroDirectRegisterView
      plans={plans}
      loggedInUser={
        user
          ? {
              name: user.name,
              identifier: user.email || user.phone || "",
            }
          : null
      }
    />
  );
}
