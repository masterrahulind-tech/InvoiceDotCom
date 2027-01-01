import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ShieldAlert, ArrowLeft, Home } from "lucide-react";
import { AdminShell } from "./_components/AdminShell";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/super-admin");
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      systemRole: true,
    },
  });

  if (!dbUser || dbUser.systemRole !== "SUPER_ADMIN") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f6fb] p-6 relative overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-rose-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 w-full max-w-md bg-white/90 backdrop-blur-xl rounded-3xl border border-slate-200/80 shadow-2xl p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-rose-500 to-orange-500 flex items-center justify-center mx-auto mb-5 shadow-lg shadow-rose-500/25">
            <ShieldAlert className="w-8 h-8 text-white" />
          </div>
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest bg-rose-50 text-rose-600 border border-rose-200 mb-3">
            403 · Restricted Area
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Super Admin Access Required
          </h1>
          <p className="text-sm text-slate-500 mt-2.5 leading-relaxed">
            Your account does not have the required permissions to access the platform control center.
          </p>
          <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white text-sm font-semibold shadow-md shadow-indigo-500/25 hover:opacity-95 transition-all"
            >
              <Home className="w-4 h-4" /> Go to Dashboard
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-all"
            >
              <ArrowLeft className="w-4 h-4" /> Switch Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const [tenants, unverifiedTenants, plans] = await Promise.all([
    prisma.businessProfile.count(),
    prisma.businessProfile.count({ where: { isVerified: false } }),
    prisma.subscriptionPlan.count({ where: { active: true } }),
  ]);

  return (
    <AdminShell
      adminUser={{
        name: dbUser.name,
        email: dbUser.email,
        phone: dbUser.phone,
      }}
      counts={{
        tenants,
        unverifiedTenants,
        plans,
      }}
    >
      {children}
    </AdminShell>
  );
}
