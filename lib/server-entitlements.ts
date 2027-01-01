import { prisma } from "./prisma";
import { resolveTenantServices } from "./entitlements";

export async function checkServiceAccess(
  businessProfileId: string,
  serviceKey: string
): Promise<{ allowed: boolean; planName: string }> {
  const sub = await prisma.tenantSubscription.findUnique({
    where: { businessProfileId },
    include: { plan: true },
  });

  if (!sub) {
    return { allowed: true, planName: "Free Starter" };
  }

  const resolved = resolveTenantServices({
    planServiceKeys: sub.plan?.serviceKeys,
    customServices: sub.customServices,
    restrictedServices: sub.restrictedServices,
    subscriptionStatus: sub.status,
  });

  return {
    allowed: !resolved.isSuspended && resolved.activeServices.includes(serviceKey),
    planName: sub.plan?.name || "Current Plan",
  };
}
