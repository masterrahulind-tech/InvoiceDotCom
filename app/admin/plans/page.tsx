import { prisma } from "@/lib/prisma";
import { ALL_SERVICE_KEYS, parseJsonKeyList } from "@/lib/entitlements";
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
    const parsedServices = parseJsonKeyList(plan.serviceKeys, []);
    return {
      id: plan.id,
      name: plan.name,
      priceMonthly: plan.priceMonthly,
      priceYearly: plan.priceYearly,
      features,
      serviceKeys: parsedServices.length > 0 ? parsedServices : ALL_SERVICE_KEYS,
      businessCategory: plan.businessCategory || "ALL",
      subscriptionType: plan.subscriptionType || "CORE",
      durationDays: plan.durationDays ?? 30,
      invoiceLimitMonthly: plan.invoiceLimitMonthly,
      invoiceLimitYearly: plan.invoiceLimitYearly,
      maxUsers: plan.maxUsers,
      maxUpiMethods: plan.maxUpiMethods,
      active: plan.active,
      subscriberCount: plan._count.subscriptions,
      createdAt: plan.createdAt.toISOString(),
    };
  });

  return <PlansManager initialPlans={initialPlans} autoOpenCreate={params.new === "1"} />;
}
