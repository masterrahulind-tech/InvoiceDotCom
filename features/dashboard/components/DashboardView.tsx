"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Building2,
  Key,
  Tag,
  Home,
  Briefcase,
  FileText,
  Users,
  Bell,
  CreditCard,
  Plus,
  ArrowRight,
  ArrowUpRight,
  Landmark,
  FileCheck,
  IndianRupee,
  Activity,
  Receipt,
  CheckCircle2,
  TrendingUp,
  BarChart3,
  Clock,
  Send,
} from "lucide-react";
import { KpiCard, DashCard } from "./DashboardUI";

export function DashboardView() {
  const [completedActs, setCompletedActs] = useState<number[]>([]);
  const [rentTab, setRentTab] = useState<"all" | "due" | "overdue" | "paid">("all");
  const [remindedName, setRemindedName] = useState<string | null>(null);

  const stats = {
    totalProperties: 124,
    propertiesSold: 8,
    propertiesRented: 31,
    salesValue: 24500000,
    monthlyRentExpected: 425000,
    rentReceived: 370000,
    pendingReceivables: 55000,
    overdueRent: 25000,
    commissionEarned: 185000,
    commissionPending: 65000,
  };

  const rentCollectedPct = Math.round((stats.rentReceived / stats.monthlyRentExpected) * 100);

  const rentRows = [
    { name: "Rahul", prop: "Flat A-302", date: "05 Sep", amt: 18000, status: "Due" },
    { name: "Amit", prop: "Shop 12", date: "07 Sep", amt: 25000, status: "Paid" },
    { name: "Neha", prop: "Flat B-201", date: "10 Sep", amt: 16000, status: "Overdue" },
  ];

  const visibleRentRows = rentRows.filter((r) =>
    rentTab === "all" ? true : r.status.toLowerCase() === rentTab
  );

  const toggleActivity = (idx: number) => {
    setCompletedActs((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const handleRemind = (name: string) => {
    setRemindedName(name);
    setTimeout(() => setRemindedName((cur) => (cur === name ? null : cur)), 2500);
  };

  const quickActions = [
    {
      label: "Add Client",
      sub: "New lead or buyer",
      icon: Users,
      href: "/parties",
      iconCls: "bg-blue-50 text-blue-600",
      hoverBorder: "hover:border-blue-300",
    },
    {
      label: "Rental Agreement",
      sub: "Draft & share",
      icon: FileCheck,
      href: "/invoices/new?type=RENTAL_AGREEMENT&transaction=RENT",
      iconCls: "bg-violet-50 text-violet-600",
      hoverBorder: "hover:border-violet-300",
    },
    {
      label: "Record Rent",
      sub: "Issue rent receipt",
      icon: IndianRupee,
      href: "/invoices/new?type=RENT_RECEIPT&transaction=RENT",
      iconCls: "bg-emerald-50 text-emerald-600",
      hoverBorder: "hover:border-emerald-300",
    },
    {
      label: "Record Sale",
      sub: "Tax invoice & GST",
      icon: Landmark,
      href: "/invoices/new?type=TAX_INVOICE&transaction=SELL",
      iconCls: "bg-indigo-50 text-indigo-600",
      hoverBorder: "hover:border-indigo-300",
    },
    {
      label: "Record Expense",
      sub: "Maintenance & ops",
      icon: CreditCard,
      href: "/expenses",
      iconCls: "bg-amber-50 text-amber-600",
      hoverBorder: "hover:border-amber-300",
    },
    {
      label: "Create Quotation",
      sub: "Price proposal",
      icon: FileText,
      href: "/invoices/new?type=QUOTATION",
      iconCls: "bg-rose-50 text-rose-600",
      hoverBorder: "hover:border-rose-300",
    },
  ];

  const invoiceTotal = 12 + 28 + 43 + 9;
  const invoiceStats = [
    { label: "Draft", count: 12, color: "bg-slate-400", text: "text-slate-700" },
    { label: "Sent", count: 28, color: "bg-blue-500", text: "text-blue-700" },
    { label: "Paid", count: 43, color: "bg-emerald-500", text: "text-emerald-700" },
    { label: "Overdue", count: 9, color: "bg-rose-500", text: "text-rose-700" },
  ];

  return (
    <div className="space-y-6">
      {/* ═══════ Premium Executive Hero Banner + Action Buttons ═══════ */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f1117] via-[#171b2d] to-[#1e1b4b] p-6 sm:p-8 text-white shadow-xl shadow-slate-900/10 border border-white/10">
        <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 w-72 h-72 rounded-full bg-violet-500/20 blur-3xl" />

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-indigo-200 backdrop-blur-sm">
                <Building2 className="w-3 h-3 text-cyan-300" /> Real Estate Profile
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-400/15 border border-emerald-400/25 text-[10px] font-bold text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {rentCollectedPct}% Rent Collected
              </span>
            </div>
            <h1
              className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight"
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
            >
              Real Estate Command Dashboard
            </h1>
            <p className="mt-2 text-sm text-slate-300/90 leading-relaxed max-w-xl">
              Manage properties, leads, rent collections, GST invoices, and broker commissions from one unified workspace.
            </p>
          </div>

          {/* Primary Buttons Section */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/invoices/new?clear=true"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs sm:text-sm font-bold shadow-lg shadow-black/20 transition-all active:scale-[0.98]"
              style={{ fontFamily: "var(--font-montserrat), sans-serif" }}
            >
              <Plus className="w-4 h-4 text-[#6730e3]" /> New Invoice
            </Link>
            <Link
              href="/properties/new"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] hover:opacity-95 text-white text-xs sm:text-sm font-bold shadow-lg shadow-indigo-500/30 transition-all active:scale-[0.98]"
              style={{ fontFamily: "var(--font-montserrat), sans-serif" }}
            >
              <Building2 className="w-4 h-4" /> Add Property
            </Link>
            <Link
              href="/parties"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs sm:text-sm font-semibold backdrop-blur-sm transition-all active:scale-[0.98]"
            >
              <Users className="w-4 h-4" /> Leads
            </Link>
            <Link
              href="/reports"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-slate-200 hover:text-white text-xs sm:text-sm font-semibold backdrop-blur-sm transition-all active:scale-[0.98]"
            >
              <BarChart3 className="w-4 h-4" /> Reports
            </Link>
          </div>
        </div>
      </section>

      {/* ═══════ KPI Cards Grid (6 Cards) ═══════ */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <KpiCard
          label="Total Properties"
          value={stats.totalProperties.toString()}
          icon={<Building2 className="w-5 h-5" />}
          iconBg="#f1f5f9"
          iconColor="#334155"
          borderHover="#475569"
          href="/properties"
          sub={
            <>
              <span className="text-xs font-medium text-slate-500">Active portfolio listings</span>
              <span className="text-xs font-bold text-slate-700 inline-flex items-center gap-0.5">
                View <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </>
          }
        />
        <KpiCard
          label="Properties Rented"
          value={stats.propertiesRented.toString()}
          icon={<Key className="w-5 h-5" />}
          iconBg="#e0f2fe"
          iconColor="#0284c7"
          borderHover="#0284c7"
          href="/properties"
          sub={
            <>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[11px] font-bold">
                <TrendingUp className="w-3 h-3" /> 25% occupancy
              </span>
              <span className="text-xs font-semibold text-sky-600">Active leases</span>
            </>
          }
        />
        <KpiCard
          label="Properties Sold"
          value={stats.propertiesSold.toString()}
          icon={<Tag className="w-5 h-5" />}
          iconBg="#dcfce7"
          iconColor="#16a34a"
          borderHover="#16a34a"
          href="/transactions"
          sub={
            <>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                <CheckCircle2 className="w-3 h-3" /> Closed deals
              </span>
              <span className="text-xs font-semibold text-emerald-600">This FY</span>
            </>
          }
        />
        <KpiCard
          label="Sales Value"
          value={`₹${stats.salesValue.toLocaleString("en-IN")}`}
          icon={<IndianRupee className="w-5 h-5" />}
          iconBg="#f3e8ff"
          iconColor="#7e22ce"
          borderHover="#9333ea"
          href="/transactions"
          sub={
            <>
              <span className="text-xs font-medium text-slate-500">Gross transaction volume</span>
              <span className="text-xs font-bold text-purple-700">₹2.45 Cr</span>
            </>
          }
        />
        <KpiCard
          label="Expected Rent"
          value={`₹${stats.monthlyRentExpected.toLocaleString("en-IN")}`}
          icon={<Home className="w-5 h-5" />}
          iconBg="#eef2ff"
          iconColor="#4f46e5"
          borderHover="#4f46e5"
          href="/invoices"
          sub={
            <div className="w-full space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="text-emerald-600">
                  Received ₹{stats.rentReceived.toLocaleString("en-IN")}
                </span>
                <span className="text-indigo-600">{rentCollectedPct}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500"
                  style={{ width: `${rentCollectedPct}%` }}
                />
              </div>
            </div>
          }
        />
        <KpiCard
          label="Commission Earned"
          value={`₹${stats.commissionEarned.toLocaleString("en-IN")}`}
          icon={<Briefcase className="w-5 h-5" />}
          iconBg="#fff7ed"
          iconColor="#ea580c"
          borderHover="#ea580c"
          href="/commissions"
          sub={
            <>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 text-[11px] font-bold">
                <Clock className="w-3 h-3" /> Pending: ₹{stats.commissionPending.toLocaleString("en-IN")}
              </span>
              <span className="text-xs font-bold text-orange-600 inline-flex items-center gap-0.5">
                Track <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </>
          }
        />
      </section>

      {/* ═══════ Quick Action Buttons Deck ═══════ */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Quick Actions
          </h2>
          <Link
            href="/invoices/new?clear=true"
            className="text-xs font-bold text-[#6730e3] hover:underline inline-flex items-center gap-1"
          >
            All document types <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {quickActions.map((action, i) => {
            const Icon = action.icon;
            return (
              <Link
                href={action.href}
                key={i}
                className={`group flex flex-col gap-2.5 p-3.5 bg-white border border-slate-200/80 rounded-2xl shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all ${action.hoverBorder}`}
              >
                <div className="flex items-center justify-between">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${action.iconCls} group-hover:scale-105 transition-transform`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-600 transition-colors" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 leading-tight">{action.label}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5 truncate">{action.sub}</div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ═══════ Analytics & Operations Grid ═══════ */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Rent Collection Overview */}
        <DashCard
          title="Rent Collection Overview"
          subtitle="Monthly rent tracking & tenant reminders"
          titleIcon={<Home className="w-4 h-4 text-indigo-600" />}
          rightSlot={
            <div className="inline-flex p-0.5 rounded-xl bg-slate-100 border border-slate-200/70">
              {(["all", "due", "overdue", "paid"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setRentTab(tab)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize transition-all cursor-pointer ${
                    rentTab === tab
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          }
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-5">
            <div className="bg-slate-50 border border-slate-200/70 p-3 rounded-xl">
              <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Expected</div>
              <div className="text-base font-extrabold text-slate-900 mt-1 tabular-nums">₹4,25,000</div>
            </div>
            <div className="bg-emerald-50 border border-emerald-200/70 p-3 rounded-xl">
              <div className="text-[10px] text-emerald-700 font-bold uppercase tracking-wider">Received</div>
              <div className="text-base font-extrabold text-emerald-700 mt-1 tabular-nums">₹3,70,000</div>
            </div>
            <div className="bg-amber-50 border border-amber-200/70 p-3 rounded-xl">
              <div className="text-[10px] text-amber-700 font-bold uppercase tracking-wider">Pending</div>
              <div className="text-base font-extrabold text-amber-700 mt-1 tabular-nums">₹55,000</div>
            </div>
            <div className="bg-rose-50 border border-rose-200/70 p-3 rounded-xl">
              <div className="text-[10px] text-rose-700 font-bold uppercase tracking-wider">Overdue</div>
              <div className="text-base font-extrabold text-rose-700 mt-1 tabular-nums">₹25,000</div>
            </div>
          </div>

          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full text-left border-collapse min-w-[400px]">
              <thead>
                <tr className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                  <th className="py-2.5 px-2">Tenant</th>
                  <th className="py-2.5 px-2">Property</th>
                  <th className="py-2.5 px-2">Due</th>
                  <th className="py-2.5 px-2">Amount</th>
                  <th className="py-2.5 px-2">Status</th>
                  <th className="py-2.5 px-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-xs">
                {visibleRentRows.map((t, i) => (
                  <tr key={i} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-2 font-bold text-slate-800">{t.name}</td>
                    <td className="py-3 px-2 text-slate-500">{t.prop}</td>
                    <td className="py-3 px-2 text-slate-600">{t.date}</td>
                    <td className="py-3 px-2 font-bold text-slate-900 tabular-nums">
                      ₹{t.amt.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-2">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          t.status === "Paid"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : t.status === "Overdue"
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right">
                      {t.status === "Paid" ? (
                        <Link
                          href="/invoices"
                          className="text-[11px] font-semibold text-slate-500 hover:text-indigo-600"
                        >
                          Receipt
                        </Link>
                      ) : (
                        <button
                          onClick={() => handleRemind(t.name)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/70 text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          <Send className="w-3 h-3" />
                          {remindedName === t.name ? "Sent!" : "Remind"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {visibleRentRows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                      No rent records in this status.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </DashCard>

        {/* Invoice & Payment Summary */}
        <DashCard
          title="Invoice & Payment Summary"
          subtitle="Billing velocity and outstanding balance"
          titleIcon={<Receipt className="w-4 h-4 text-slate-700" />}
          actionHref="/invoices"
          actionLabel="View Invoices"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-3">
              {invoiceStats.map((s) => {
                const pct = Math.round((s.count / invoiceTotal) * 100);
                return (
                  <div key={s.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600">{s.label}</span>
                      <span className={`font-bold tabular-nums ${s.text}`}>
                        {s.count} <span className="text-slate-400 font-medium">({pct}%)</span>
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className={`h-full rounded-full ${s.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2.5 sm:border-l sm:border-slate-100 sm:pl-5">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Total Invoice Amt
                </div>
                <div className="text-lg font-extrabold text-slate-900 mt-0.5 tabular-nums">₹12.5 L</div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200/70">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  Received
                </div>
                <div className="text-lg font-extrabold text-emerald-700 mt-0.5 tabular-nums">₹9.8 L</div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/70">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                  Outstanding
                </div>
                <div className="text-lg font-extrabold text-amber-700 mt-0.5 tabular-nums">₹2.7 L</div>
              </div>
            </div>
          </div>
        </DashCard>

        {/* Lead Pipeline */}
        <DashCard
          title="Lead Pipeline"
          subtitle="Conversion stages across active buyers & tenants"
          titleIcon={<Users className="w-4 h-4 text-blue-600" />}
          actionHref="/parties"
          actionLabel="Manage Leads"
        >
          <div className="grid grid-cols-5 gap-2 text-center py-2">
            {[
              { label: "New", count: 35, bar: "bg-blue-500", text: "text-blue-600", bg: "bg-blue-50 border-blue-100" },
              { label: "Contacted", count: 27, bar: "bg-violet-500", text: "text-violet-600", bg: "bg-violet-50 border-violet-100" },
              { label: "Visit", count: 14, bar: "bg-amber-500", text: "text-amber-600", bg: "bg-amber-50 border-amber-100" },
              { label: "Negotiate", count: 8, bar: "bg-rose-500", text: "text-rose-600", bg: "bg-rose-50 border-rose-100" },
              { label: "Booked", count: 4, bar: "bg-emerald-500", text: "text-emerald-600", bg: "bg-emerald-50 border-emerald-100" },
            ].map((stage, i) => (
              <div
                key={i}
                className={`relative rounded-xl p-3 border ${stage.bg} transition-transform hover:-translate-y-0.5`}
              >
                <div className={`text-xl sm:text-2xl font-extrabold tabular-nums ${stage.text}`}>
                  {stage.count}
                </div>
                <div className="text-[10px] font-bold text-slate-600 mt-1 truncate">
                  {stage.label}
                </div>
                <div className="mt-2 h-1 w-full rounded-full bg-white/80 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${stage.bar}`}
                    style={{ width: `${Math.max(15, Math.round((stage.count / 35) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </DashCard>

        {/* Property Transactions */}
        <DashCard
          title="Property Transactions"
          subtitle="Live listing and deal statuses"
          titleIcon={<Activity className="w-4 h-4 text-teal-600" />}
          actionHref="/properties"
          actionLabel="Browse All"
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { label: "For Sale", count: 24, dot: "bg-blue-500" },
              { label: "Sold", count: 8, dot: "bg-emerald-500" },
              { label: "For Rent", count: 17, dot: "bg-indigo-500" },
              { label: "Rented", count: 6, dot: "bg-cyan-500" },
              { label: "Negotiation", count: 5, dot: "bg-amber-500" },
              { label: "Closed", count: 12, dot: "bg-slate-400" },
            ].map((t, i) => (
              <Link
                href="/properties"
                key={i}
                className="bg-slate-50/80 hover:bg-white p-3.5 rounded-xl border border-slate-200/70 hover:border-indigo-200 hover:shadow-xs transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className={`w-2 h-2 rounded-full ${t.dot}`} />
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-300" />
                </div>
                <div className="text-xl font-extrabold text-slate-900 mt-2 tabular-nums">
                  {t.count}
                </div>
                <div className="text-xs font-semibold text-slate-500">{t.label}</div>
              </Link>
            ))}
          </div>
        </DashCard>

        {/* Upcoming Activities */}
        <DashCard
          title="Upcoming & Important Activities"
          subtitle="Click items to mark complete"
          titleIcon={<Bell className="w-4 h-4 text-amber-500" />}
        >
          <div className="space-y-2.5">
            {[
              { text: "Rent due tomorrow for Flat B-201", type: "Rent", cls: "text-indigo-700 bg-indigo-50 border-indigo-200" },
              { text: "Site visit with Mr. Sharma at 4 PM", type: "Visit", cls: "text-orange-700 bg-orange-50 border-orange-200" },
              { text: "Agreement expiring for Shop 12", type: "Expiry", cls: "text-rose-700 bg-rose-50 border-rose-200" },
              { text: "Follow-up with buyer (Prop-1024)", type: "Call", cls: "text-emerald-700 bg-emerald-50 border-emerald-200" },
            ].map((act, i) => {
              const done = completedActs.includes(i);
              return (
                <button
                  key={i}
                  onClick={() => toggleActivity(i)}
                  className={`w-full text-left flex items-center gap-3 px-3.5 py-3 rounded-xl border transition-all cursor-pointer ${
                    done
                      ? "bg-emerald-50/40 border-emerald-200/70 opacity-70"
                      : "bg-slate-50/70 hover:bg-white border-slate-200/70 hover:border-indigo-200"
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                      done
                        ? "bg-emerald-500 border-emerald-500 text-white"
                        : "bg-white border-slate-300"
                    }`}
                  >
                    {done && <CheckCircle2 className="w-3.5 h-3.5" />}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${act.cls}`}>
                    {act.type}
                  </span>
                  <span
                    className={`text-xs font-semibold flex-1 ${
                      done ? "line-through text-slate-400" : "text-slate-700"
                    }`}
                  >
                    {act.text}
                  </span>
                </button>
              );
            })}
          </div>
        </DashCard>

        {/* Documents Requiring Attention */}
        <DashCard
          title="Documents Requiring Attention"
          subtitle="Pending KYC, NOC & renewals"
          titleIcon={<FileText className="w-4 h-4 text-pink-600" />}
          actionHref="/invoices"
          actionLabel="Open Docs"
          actionColor="#db2777"
        >
          <div className="space-y-2.5">
            {[
              { doc: "KYC Pending", property: "Flat A-302", party: "Rahul (Tenant)", status: "Required", badgeCls: "text-amber-700 border-amber-200 bg-amber-50 hover:bg-amber-100" },
              { doc: "NOC Missing", property: "Prop-1024", party: "Owner: XYZ", status: "Urgent", badgeCls: "text-rose-700 border-rose-200 bg-rose-50 hover:bg-rose-100" },
              { doc: "Agreement Renewal", property: "Shop 12", party: "Amit (Tenant)", status: "Next Week", badgeCls: "text-indigo-700 border-indigo-200 bg-indigo-50 hover:bg-indigo-100" },
            ].map((doc, i) => (
              <div
                key={i}
                className="flex flex-wrap justify-between items-center gap-3 p-3.5 rounded-xl bg-gradient-to-r from-pink-50/60 to-rose-50/30 border border-pink-200/70"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900">{doc.doc}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {doc.property} · {doc.party}
                  </div>
                </div>
                <Link
                  href="/parties"
                  className={`inline-flex items-center gap-1 text-[11px] font-bold border px-3 py-1.5 rounded-lg transition-colors ${doc.badgeCls}`}
                >
                  {doc.status} <ArrowUpRight className="w-3 h-3" />
                </Link>
              </div>
            ))}
          </div>
        </DashCard>
      </section>
    </div>
  );
}
