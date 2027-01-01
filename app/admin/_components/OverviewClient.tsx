"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Users,
  Building2,
  CreditCard,
  IndianRupee,
  ShieldCheck,
  ShieldAlert,
  ArrowUpRight,
  Download,
  FileText,
  Layers,
  UserPlus,
  TrendingUp,
  CheckCircle2,
  Clock,
  ExternalLink,
  Plus,
} from "lucide-react";
import { useAdminToast } from "./AdminToast";

export interface MonthlyMetric {
  label: string;
  users: number;
  tenants: number;
  gmv: number;
  invoices: number;
}

export interface VerticalStat {
  vertical: string;
  count: number;
}

export interface RecentTenant {
  id: string;
  businessName: string;
  ownerName: string;
  vertical: string;
  isVerified: boolean;
  planName: string;
  invoiceCount: number;
  createdAt: string;
}

export interface RecentInvoice {
  id: string;
  invoiceNo: string;
  businessName: string;
  totalAmount: number;
  status: string;
  createdAt: string;
}

export interface OverviewData {
  kpis: {
    userCount: number;
    newUsers30d: number;
    businessCount: number;
    verifiedCount: number;
    unverifiedCount: number;
    subscriptionCount: number;
    activePlansCount: number;
    mrr: number;
    arr: number;
    invoiceCount: number;
    clientCount: number;
    totalGmv: number;
  };
  monthly: MonthlyMetric[];
  verticals: VerticalStat[];
  recentTenants: RecentTenant[];
  recentInvoices: RecentInvoice[];
}

function formatINR(value: number) {
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(2)}Cr`;
  if (value >= 100000) return `₹${(value / 100000).toFixed(2)}L`;
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

const VERTICAL_COLORS = [
  "from-violet-600 to-indigo-500",
  "from-blue-600 to-cyan-500",
  "from-emerald-600 to-teal-500",
  "from-amber-500 to-orange-500",
  "from-rose-500 to-pink-500",
  "from-slate-600 to-slate-500",
];

export function OverviewClient({ data }: { data: OverviewData }) {
  const { showToast } = useAdminToast();
  const [chartTab, setChartTab] = useState<"gmv" | "tenants" | "users">("gmv");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const { kpis, monthly, verticals, recentTenants, recentInvoices } = data;
  const verifiedPct =
    kpis.businessCount > 0 ? Math.round((kpis.verifiedCount / kpis.businessCount) * 100) : 0;
  const conversionPct =
    kpis.businessCount > 0 ? Math.round((kpis.subscriptionCount / kpis.businessCount) * 100) : 0;

  const seriesValues = monthly.map((m) =>
    chartTab === "gmv" ? m.gmv : chartTab === "tenants" ? m.tenants : m.users
  );
  const maxVal = Math.max(...seriesValues, 1);
  const seriesTotal = seriesValues.reduce((sum, v) => sum + v, 0);

  const handleExportSnapshot = () => {
    const rows = [
      ["Metric", "Value"],
      ["Total Users", String(kpis.userCount)],
      ["New Users (30d)", String(kpis.newUsers30d)],
      ["Registered Tenants", String(kpis.businessCount)],
      ["Verified Tenants", String(kpis.verifiedCount)],
      ["Pending Verification", String(kpis.unverifiedCount)],
      ["Active Subscriptions", String(kpis.subscriptionCount)],
      ["Estimated MRR (INR)", String(kpis.mrr)],
      ["Estimated ARR (INR)", String(kpis.arr)],
      ["Total Invoices", String(kpis.invoiceCount)],
      ["Total Platform GMV (INR)", String(Math.round(kpis.totalGmv))],
      ["Total Clients/Parties", String(kpis.clientCount)],
      [],
      ["Month", "New Users", "New Tenants", "Invoices", "GMV (INR)"],
      ...monthly.map((m) => [
        m.label,
        String(m.users),
        String(m.tenants),
        String(m.invoices),
        String(Math.round(m.gmv)),
      ]),
    ];

    const csv = rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `invoicedotcom-platform-snapshot-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    showToast({
      variant: "success",
      title: "Platform snapshot exported",
      description: "Downloaded CSV summary with KPIs and 6-month trends.",
    });
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto space-y-6">
      {/* ═══════ Executive Hero Banner + Quick Action Buttons ═══════ */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1e0b4b] via-[#311b92] to-[#1d4ed8] p-6 sm:p-8 text-white shadow-xl shadow-indigo-950/20 border border-white/10">
        {/* Ambient Mesh Glows */}
        <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-fuchsia-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 w-72 h-72 rounded-full bg-cyan-400/20 blur-3xl" />

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold tracking-wider uppercase text-indigo-200 mb-3 backdrop-blur-sm">
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-300" />
              Super Admin Command Center
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
              Everything happening across InvoiceDotCom
            </h2>
            <p className="mt-2 text-sm text-slate-300/90 leading-relaxed max-w-xl">
              Monitor live tenant onboarding, subscription revenue, billing velocity, and verification queues in real time.
            </p>
          </div>

          {/* Primary Button Section */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/admin/tenants"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-sm font-bold shadow-lg shadow-black/20 transition-all active:scale-[0.98]"
            >
              <Building2 className="w-4 h-4 text-indigo-600" />
              Manage Tenants
            </Link>

            {kpis.unverifiedCount > 0 && (
              <Link
                href="/admin/tenants?status=unverified"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 text-amber-100 text-sm font-semibold backdrop-blur-sm transition-all active:scale-[0.98]"
              >
                <ShieldAlert className="w-4 h-4 text-amber-300" />
                Verify Pending
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-extrabold">
                  {kpis.unverifiedCount}
                </span>
              </Link>
            )}

            <Link
              href="/admin/plans"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-semibold backdrop-blur-sm transition-all active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" />
              Plans
            </Link>

            <button
              onClick={handleExportSnapshot}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-slate-200 hover:text-white text-sm font-semibold backdrop-blur-sm transition-all active:scale-[0.98] cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          </div>
        </div>
      </section>

      {/* ═══════ 4 Primary KPI Cards ═══════ */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Total Users */}
        <div className="group bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md hover:border-blue-200 transition-all">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Total Users
              </p>
              <h3 className="mt-2 text-3xl font-extrabold text-slate-900 tracking-tight tabular-nums">
                {kpis.userCount.toLocaleString("en-IN")}
              </h3>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center ring-1 ring-blue-100 group-hover:scale-105 transition-transform">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200/70">
              <UserPlus className="w-3 h-3" /> +{kpis.newUsers30d} last 30d
            </span>
            <Link
              href="/admin/tenants"
              className="text-slate-400 hover:text-blue-600 font-semibold inline-flex items-center gap-0.5 transition-colors"
            >
              View <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Registered Tenants */}
        <div className="group bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Registered Tenants
              </p>
              <h3 className="mt-2 text-3xl font-extrabold text-slate-900 tracking-tight tabular-nums">
                {kpis.businessCount.toLocaleString("en-IN")}
              </h3>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center ring-1 ring-indigo-100 group-hover:scale-105 transition-transform">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-emerald-600">{kpis.verifiedCount} verified ({verifiedPct}%)</span>
              <span className="text-slate-400">{kpis.unverifiedCount} pending</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
                style={{ width: `${verifiedPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Active Subscriptions */}
        <div className="group bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md hover:border-emerald-200 transition-all">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Paid Subscriptions
              </p>
              <h3 className="mt-2 text-3xl font-extrabold text-slate-900 tracking-tight tabular-nums">
                {kpis.subscriptionCount.toLocaleString("en-IN")}
              </h3>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center ring-1 ring-emerald-100 group-hover:scale-105 transition-transform">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200/70">
              <TrendingUp className="w-3 h-3" /> {conversionPct}% conversion
            </span>
            <Link
              href="/admin/plans"
              className="text-slate-400 hover:text-emerald-600 font-semibold inline-flex items-center gap-0.5 transition-colors"
            >
              Plans <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Estimated MRR */}
        <div className="group relative overflow-hidden bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md hover:border-violet-200 transition-all">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Estimated MRR
              </p>
              <h3 className="mt-2 text-3xl font-extrabold text-slate-900 tracking-tight tabular-nums">
                {formatINR(kpis.mrr)}
              </h3>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center ring-1 ring-violet-100 group-hover:scale-105 transition-transform">
              <IndianRupee className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">
              ARR: <span className="font-bold text-slate-800">{formatINR(kpis.arr)}</span>
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 font-semibold border border-violet-200/70">
              {kpis.activePlansCount} active plans
            </span>
          </div>
        </div>
      </section>

      {/* ═══════ Secondary Platform Pulse Strip ═══════ */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: "Invoices Created",
            value: kpis.invoiceCount.toLocaleString("en-IN"),
            icon: FileText,
            tint: "text-indigo-600 bg-indigo-50",
          },
          {
            label: "Platform GMV",
            value: formatINR(kpis.totalGmv),
            icon: IndianRupee,
            tint: "text-emerald-600 bg-emerald-50",
          },
          {
            label: "Total Parties / Clients",
            value: kpis.clientCount.toLocaleString("en-IN"),
            icon: Users,
            tint: "text-blue-600 bg-blue-50",
          },
          {
            label: "Active Plan Tiers",
            value: kpis.activePlansCount.toLocaleString("en-IN"),
            icon: Layers,
            tint: "text-violet-600 bg-violet-50",
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="flex items-center gap-3.5 bg-white rounded-2xl px-4 py-3.5 border border-slate-200/75 shadow-xs"
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${stat.tint}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-slate-400 truncate">{stat.label}</div>
                <div className="text-base font-extrabold text-slate-900 tabular-nums truncate">
                  {stat.value}
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* ═══════ Analytics Chart + Vertical Breakdown ═══════ */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* 6-Month Analytics Card */}
        <div className="xl:col-span-8 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                6-Month Growth & Revenue Analytics
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {chartTab === "gmv"
                  ? `Total billed across last 6 months: ${formatINR(seriesTotal)}`
                  : chartTab === "tenants"
                  ? `${seriesTotal} new business profile(s) created in last 6 months`
                  : `${seriesTotal} new user account(s) registered in last 6 months`}
              </p>
            </div>

            {/* Segmented Control Tabs */}
            <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/70 self-start sm:self-auto">
              {[
                { id: "gmv" as const, label: "Invoice GMV" },
                { id: "tenants" as const, label: "Tenants" },
                { id: "users" as const, label: "Users" },
              ].map((tab) => {
                const active = chartTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setChartTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/70"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Responsive Bar Chart */}
          <div className="flex-1 flex flex-col justify-end min-h-[250px] pt-6">
            <div className="grid grid-cols-6 gap-2 sm:gap-4 items-end h-[210px] border-b border-slate-200/80 pb-3 px-1">
              {monthly.map((m, idx) => {
                const val =
                  chartTab === "gmv" ? m.gmv : chartTab === "tenants" ? m.tenants : m.users;
                const heightPct = val === 0 ? 4 : Math.max(10, Math.round((val / maxVal) * 100));
                const isHovered = hoveredIdx === idx;
                const formatted =
                  chartTab === "gmv" ? formatINR(val) : val.toLocaleString("en-IN");

                return (
                  <div
                    key={m.label}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="relative flex flex-col items-center justify-end h-full group cursor-pointer"
                  >
                    {/* Hover Tooltip */}
                    <div
                      className={`pointer-events-none absolute -top-11 z-20 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-semibold shadow-lg whitespace-nowrap transition-all duration-150 ${
                        isHovered ? "opacity-100 -translate-y-1" : "opacity-0 translate-y-1"
                      }`}
                    >
                      <div className="leading-none">{formatted}</div>
                      <div className="text-[9px] text-slate-400 font-normal mt-0.5 leading-none">
                        {m.invoices} inv · {m.tenants} ten
                      </div>
                    </div>

                    {/* Bar Value Label */}
                    <span
                      className={`text-[10px] font-bold mb-1.5 tabular-nums transition-colors ${
                        isHovered ? "text-indigo-600" : "text-slate-400"
                      }`}
                    >
                      {val > 0 ? (chartTab === "gmv" ? formatINR(val).replace("₹", "") : val) : "0"}
                    </span>

                    {/* Bar */}
                    <div className="w-full max-w-[54px] h-[165px] rounded-t-xl bg-slate-100/70 flex items-end overflow-hidden">
                      <div
                        className={`w-full rounded-t-xl transition-all duration-500 ${
                          chartTab === "gmv"
                            ? "bg-gradient-to-t from-[#6730e3] via-indigo-500 to-blue-400"
                            : chartTab === "tenants"
                            ? "bg-gradient-to-t from-emerald-600 via-teal-500 to-cyan-400"
                            : "bg-gradient-to-t from-blue-600 via-sky-500 to-indigo-400"
                        } ${isHovered ? "brightness-110 shadow-lg" : "opacity-90"}`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-6 gap-2 sm:gap-4 mt-2.5 text-center">
              {monthly.map((m, idx) => (
                <span
                  key={m.label}
                  className={`text-xs font-semibold transition-colors ${
                    hoveredIdx === idx ? "text-indigo-600" : "text-slate-500"
                  }`}
                >
                  {m.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Vertical Breakdown Card */}
        <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">Industry Verticals</h3>
              <p className="text-xs text-slate-500 mt-0.5">Distribution of registered businesses</p>
            </div>
            <Link
              href="/admin/tenants"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-0.5"
            >
              Filter <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex-1 space-y-4">
            {verticals.length > 0 ? (
              verticals.map((v, i) => {
                const pct =
                  kpis.businessCount > 0 ? Math.round((v.count / kpis.businessCount) * 100) : 0;
                const grad = VERTICAL_COLORS[i % VERTICAL_COLORS.length];
                return (
                  <Link
                    key={v.vertical}
                    href={`/admin/tenants?vertical=${encodeURIComponent(v.vertical)}`}
                    className="block group"
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-700 group-hover:text-indigo-600 capitalize transition-colors">
                        {v.vertical.replace(/[-_]/g, " ")}
                      </span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {v.count}{" "}
                        <span className="text-slate-400 font-medium">({pct}%)</span>
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${grad} transition-all duration-500 group-hover:brightness-110`}
                        style={{ width: `${Math.max(pct, 4)}%` }}
                      />
                    </div>
                  </Link>
                );
              })
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center py-8">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                  <Building2 className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-slate-700">No tenants registered yet</p>
                <p className="text-xs text-slate-400 mt-1">
                  Vertical distribution will appear once businesses onboard.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ═══════ Quick Action Buttons Section ═══════ */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Admin Quick Controls
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <Link
            href="/admin/tenants?status=unverified"
            className="group flex items-start gap-3.5 p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md hover:border-amber-300 transition-all"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 group-hover:bg-amber-100 transition-colors">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900 group-hover:text-amber-700 transition-colors truncate">
                  Verify Tenants
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                  {kpis.unverifiedCount}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">Approve pending GST & business profiles</p>
            </div>
          </Link>

          <Link
            href="/admin/plans?new=1"
            className="group flex items-start gap-3.5 p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md hover:border-indigo-300 transition-all"
          >
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 group-hover:bg-indigo-100 transition-colors">
              <Plus className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900 group-hover:text-indigo-700 transition-colors truncate">
                  Create Plan
                </span>
                <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-600 transition-colors" />
              </div>
              <p className="text-xs text-slate-500 mt-1">Launch new monthly or yearly pricing tiers</p>
            </div>
          </Link>

          <button
            onClick={handleExportSnapshot}
            className="group flex items-start gap-3.5 p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md hover:border-emerald-300 transition-all text-left cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:bg-emerald-100 transition-colors">
              <Download className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900 group-hover:text-emerald-700 transition-colors truncate">
                  Export Snapshot
                </span>
                <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 transition-colors" />
              </div>
              <p className="text-xs text-slate-500 mt-1">Download platform KPIs & trend CSV</p>
            </div>
          </button>

          <Link
            href="/dashboard"
            className="group flex items-start gap-3.5 p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md hover:border-violet-300 transition-all"
          >
            <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0 group-hover:bg-violet-100 transition-colors">
              <ExternalLink className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900 group-hover:text-violet-700 transition-colors truncate">
                  Open User App
                </span>
                <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-violet-600 transition-colors" />
              </div>
              <p className="text-xs text-slate-500 mt-1">Switch to business billing workspace</p>
            </div>
          </Link>
        </div>
      </section>

      {/* ═══════ Recent Tenants + Recent Invoices ═══════ */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Recent Tenants */}
        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Recently Onboarded Tenants</h3>
              <p className="text-xs text-slate-500 mt-0.5">Latest businesses joining the platform</p>
            </div>
            <Link
              href="/admin/tenants"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 text-xs font-semibold text-slate-600 transition-all"
            >
              View All <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-6">Business</th>
                  <th className="py-3 px-4">Plan</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentTenants.map((tenant) => (
                  <tr key={tenant.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-6 whitespace-nowrap">
                      <div className="font-semibold text-slate-900">{tenant.businessName}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {tenant.ownerName} ·{" "}
                        <span className="capitalize">{tenant.vertical}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/70">
                        {tenant.planName}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {tenant.isVerified ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                          <CheckCircle2 className="w-3 h-3" /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200/70">
                          <Clock className="w-3 h-3" /> Pending
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <Link
                        href={`/admin/tenants?tenant=${tenant.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 text-xs font-semibold text-slate-700 hover:text-indigo-700 transition-all"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
                {recentTenants.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-sm text-slate-400">
                      No businesses registered yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Invoices Activity Feed */}
        <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Recent Billing Activity</h3>
              <p className="text-xs text-slate-500 mt-0.5">Latest invoices generated platform-wide</p>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
              Live
            </span>
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {recentInvoices.map((inv) => {
              const statusStyle =
                inv.status === "paid"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200/70"
                  : inv.status === "partially_paid"
                  ? "bg-amber-50 text-amber-700 border-amber-200/70"
                  : inv.status === "draft"
                  ? "bg-slate-100 text-slate-600 border-slate-200"
                  : "bg-rose-50 text-rose-700 border-rose-200/70";
              return (
                <div
                  key={inv.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {inv.invoiceNo}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        {inv.businessName} · {formatDate(inv.createdAt)}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold text-slate-900 tabular-nums">
                      {formatINR(inv.totalAmount)}
                    </div>
                    <span
                      className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${statusStyle}`}
                    >
                      {inv.status.replace(/_/g, " ")}
                    </span>
                  </div>
                </div>
              );
            })}
            {recentInvoices.length === 0 && (
              <div className="py-12 px-6 text-center">
                <p className="text-sm font-medium text-slate-500">No invoices generated yet.</p>
                <p className="text-xs text-slate-400 mt-1">
                  Platform billing activity will stream here live.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
