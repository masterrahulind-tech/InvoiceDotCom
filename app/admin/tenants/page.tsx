import { prisma } from "@/lib/prisma";
import { parseJsonKeyList } from "@/lib/entitlements";
import { TenantsConsole, type TenantItem, type PlanOption } from "../_components/TenantsConsole";

export const dynamic = "force-dynamic";

export default async function AdminTenantsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; vertical?: string; tenant?: string }>;
}) {
  const params = await searchParams;

  const [tenantsRaw, plansRaw] = await Promise.all([
    prisma.businessProfile.findMany({
      include: {
        user: { select: { id: true, name: true, phone: true, email: true } },
        subscription: { include: { plan: { select: { id: true, name: true, priceMonthly: true } } } },
        _count: { select: { invoices: true, clients: true, items: true, branches: true, members: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.subscriptionPlan.findMany({
      orderBy: { priceMonthly: "asc" },
      select: { id: true, name: true, priceMonthly: true, active: true, businessCategory: true },
    }),
  ]);

  const initialTenants: TenantItem[] = tenantsRaw.map((t) => ({
    id: t.id,
    businessName: t.businessName,
    businessType: t.businessType,
    vertical: t.vertical,
    gstin: t.gstin,
    pan: t.pan,
    stateCode: t.stateCode,
    address: t.address,
    isVerified: t.isVerified,
    createdAt: t.createdAt.toISOString(),
    owner: {
      id: t.user.id,
      name: t.user.name,
      phone: t.user.phone,
      email: t.user.email,
    },
    subscription: t.subscription
      ? {
          id: t.subscription.id,
          planId: t.subscription.planId,
          planName: t.subscription.plan?.name ?? "Assigned Plan",
          priceMonthly: t.subscription.plan?.priceMonthly ?? 0,
          status: t.subscription.status,
          currentPeriodEnd: t.subscription.currentPeriodEnd
            ? t.subscription.currentPeriodEnd.toISOString()
            : null,
          cancelAtPeriodEnd: t.subscription.cancelAtPeriodEnd,
          customServices: parseJsonKeyList(t.subscription.customServices, []),
          restrictedServices: parseJsonKeyList(t.subscription.restrictedServices, []),
          customInvoiceLimitMonthly: t.subscription.customInvoiceLimitMonthly,
          customInvoiceLimitYearly: t.subscription.customInvoiceLimitYearly,
          customMaxUsers: t.subscription.customMaxUsers,
          customMaxUpiMethods: t.subscription.customMaxUpiMethods,
        }
      : null,
    counts: {
      invoices: t._count.invoices,
      clients: t._count.clients,
      items: t._count.items,
      branches: t._count.branches,
      members: t._count.members,
    },
  }));

  const plans: PlanOption[] = plansRaw;

  return (
    <TenantsConsole
      initialTenants={initialTenants}
      plans={plans}
      initialStatus={params.status}
      initialVertical={params.vertical}
      initialTenantId={params.tenant}
    />
  );
}
