import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { planMatchesCategory } from "@/lib/entitlements";
import { cachedFetch } from "@/lib/redis";
import { getVerticalRegisterConfig } from "@/lib/vertical-register-config";
import {
  VerticalDirectRegisterView,
  type VerticalPlanOption,
} from "@/features/verticals/components/VerticalDirectRegisterView";

export const dynamic = "force-dynamic";

export async function generateMetadata(context: {
  params: Promise<{ vertical: string }>;
}): Promise<Metadata> {
  const { vertical } = await context.params;
  const config = getVerticalRegisterConfig(vertical);
  if (!config) return { title: "Register | InvoiceDotCom" };
  return {
    title: `${config.title} — Direct Registration`,
    description: config.subtitle,
  };
}

export default async function VerticalDirectRegisterPage(context: {
  params: Promise<{ vertical: string }>;
}) {
  const { vertical } = await context.params;
  if (vertical.toLowerCase() === "restaurant") {
    redirect("/restro-pos/register");
  }

  const config = getVerticalRegisterConfig(vertical);
  if (!config) notFound();

  let user: Awaited<ReturnType<typeof getCurrentUser>> = null;
  let dbPlans: Array<{
    id: string;
    name: string;
    priceMonthly: number;
    priceYearly: number;
    durationDays: number;
    businessCategory: string;
    features: string;
  }> = [];

  try {
    [user, dbPlans] = await Promise.all([
      getCurrentUser(),
      cachedFetch("plans:active:v1", 300, () =>
        prisma.subscriptionPlan.findMany({
          where: { active: true },
          orderBy: { priceMonthly: "asc" },
        })
      ),
    ]);
  } catch (err) {
    console.error("VerticalDirectRegisterPage DB/cache error:", err);
  }

  const matchedPlans = dbPlans.filter((p) =>
    planMatchesCategory(p.businessCategory, config.verticalId)
  );

  const plans: VerticalPlanOption[] =
    matchedPlans.length > 0
      ? matchedPlans.map((p) => {
          let features: string[] = [];
          try {
            features = JSON.parse(p.features);
          } catch {
            features = ["GST Invoicing", "Party Ledger", "UPI QR"];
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
            features: ["GST Invoicing & UPI QR", "Party Ledger", "Stock / Listings"],
          },
          {
            id: "pro",
            name: "Business Pro",
            priceMonthly: 999,
            priceYearly: 9990,
            features: ["Unlimited GST Invoices", "Multi-Branch & Team", "GSTR-1 Reports"],
          },
        ];

  return (
    <VerticalDirectRegisterView
      config={config}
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
