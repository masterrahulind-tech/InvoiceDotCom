import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { OnboardingWizard } from "@/features/onboarding/components/OnboardingWizard";

export const metadata: Metadata = {
  title: "Setup Your Workspace",
  description: "Configure your InvoiceDotCom (IDC) business profile, GST settings, industry preset, and payment UPI QR.",
};

export default async function OnboardingPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login?redirect=/onboarding");
  }

  return <OnboardingWizard />;
}
