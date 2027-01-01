import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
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

  const [user, dbPlans] = await Promise.all([
    getCurrentUser(),
    prisma.subscriptionPlan.findMany({
      where: {
        active: true,
        businessCategory: { in: ["ALL", config.verticalId] },
      },
      orderBy: { priceMonthly: "asc" },
    }),
  ]);

  const plans: VerticalPlanOption[] =
    dbPlans.length > 0
      ? dbPlans.map((p) => {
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
