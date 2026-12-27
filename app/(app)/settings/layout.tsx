"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building, Users, MapPin, CreditCard, SlidersHorizontal } from "lucide-react";

const TABS = [
  { href: "/settings/profile", label: "Business Profile", icon: Building },
  { href: "/settings/payment", label: "Payment Methods", icon: CreditCard },
  { href: "/settings/team", label: "Team Management", icon: Users },
  { href: "/settings/branches", label: "Branches", icon: MapPin },
];

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Executive Header Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f1117] via-[#171b2d] to-[#1e1b4b] p-6 sm:p-7 text-white shadow-xl border border-white/10">
        <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="relative z-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-indigo-200 mb-2.5">
            <SlidersHorizontal className="w-3 h-3 text-cyan-300" /> Workspace Configuration
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Organization Settings
          </h1>
          <p className="text-sm text-slate-300/90 mt-1">
            Configure your business profile, payment QR/bank details, team access, and branches.
          </p>
        </div>
      </section>

      {/* Pill Navigation Tabs */}
      <div className="bg-white rounded-2xl p-2 border border-slate-200/80 shadow-xs overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1.5 min-w-max">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = pathname === tab.href || pathname.startsWith(tab.href + "/");
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  active
                    ? "bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white shadow-md shadow-indigo-500/20"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {tab.label}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Content Card */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-sm">
        {children}
      </div>
    </div>
  );
}
