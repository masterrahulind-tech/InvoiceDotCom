import { prisma } from "@/lib/prisma";
import { PlansManager, type PlanItem } from "../_components/PlansManager";

export const dynamic = "force-dynamic";

export default async function AdminPlansPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const params = await searchParams;

  const plansRaw = await prisma.subscriptionPlan.findMany({
    include: {
      _count: { select: { subscriptions: true } },
    },
    orderBy: { priceMonthly: "asc" },
  });

  const initialPlans: PlanItem[] = plansRaw.map((plan) => {
    let features: string[] = [];
    try {
      const parsed = JSON.parse(plan.features || "[]");
      features = Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      features = [];
    }
    return {
      id: plan.id,
      name: plan.name,
      priceMonthly: plan.priceMonthly,
      priceYearly: plan.priceYearly,
      features,
      active: plan.active,
      subscriberCount: plan._count.subscriptions,
      createdAt: plan.createdAt.toISOString(),
    };
  });

  return <PlansManager initialPlans={initialPlans} autoOpenCreate={params.new === "1"} />;
}
