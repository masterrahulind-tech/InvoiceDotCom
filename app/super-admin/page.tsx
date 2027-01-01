import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SuperAdminLoginView } from "./SuperAdminLoginView";

export const metadata: Metadata = {
  title: "Super Admin Gateway | InvoiceDotCom",
  robots: { index: false, follow: false },
};

export default async function SuperAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const user = await getCurrentUser();
  let signedInLabel: string | null = null;

  if (user) {
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { email: true, phone: true, systemRole: true },
    });
    if (dbUser?.systemRole === "SUPER_ADMIN") {
      redirect("/admin");
    }
    signedInLabel = dbUser?.email || dbUser?.phone || null;
  }

  return <SuperAdminLoginView currentSignedIn={signedInLabel} initialError={error || null} />;
}
