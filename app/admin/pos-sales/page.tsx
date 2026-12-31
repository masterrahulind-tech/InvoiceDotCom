"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  CheckCircle2,
  ChefHat,
  CreditCard,
  IndianRupee,
  RefreshCw,
  Star,
  Store,
  TrendingUp,
  UtensilsCrossed,
} from "lucide-react";

interface PosSalesData {
  range: string;
  summary: {
    outletsCount: number;
    paidOutletsCount: number;
    posMrr: number;
    totalOrders: number;
    settledOrders: number;
    totalPosRevenue: number;
    totalTaxCollected: number;
    avgOrderValue: number;
    activeTablesCount: number;
    activeKotsCount: number;
    reviewsCount: number;
    avgRating: number;
    loyaltyMembersCount: number;
    totalLoyaltyPoints: number;
  };
  byChannel: Record<string, { count: number; revenue: number }>;
  byPayment: Record<string, { count: number; revenue: number }>;
  outlets: Array<{
    id: string;
    businessName: string;
    ownerName: string;
    ownerEmail: string | null;
    ownerPhone: string | null;
    isVerified: boolean;
    planName: string;
    subscriptionStatus: string;
    planPriceMonthly: number;
    tablesCount: number;
    menuItemsCount: number;
    nfcCardsCount: number;
    branchesCount: number;
    ordersCount: number;
    settledCount: number;
    revenue: number;
    lastOrderAt: string | null;
  }>;
  recentOrders: Array<{
    id: string;
    orderNo: string;
    businessName: string;
    orderType: string;
    tableLabel: string | null;
    status: string;
    paymentMode: string | null;
    grandTotal: number;
    createdAt: string;
  }>;
}

export default function AdminPosSalesPage() {
  const [range, setRange] = useState("30d");
  const [data, setData] = useState<PosSalesData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async (r: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/pos-sales?range=${r}`, { cache: "no-store" });
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load(range);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [range]);

  return (
    <div className="space-y-6">
      {/* Range Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-white border border-slate-200 shadow-xs">
          {[
            { id: "today", label: "Today" },
            { id: "7d", label: "7 Days" },
            { id: "30d", label: "30 Days" },
            { id: "all", label: "All Time" },
          ].map((r) => (
            <button
              key={r.id}
              onClick={() => setRange(r.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                range === r.id
                  ? "bg-slate-900 text-amber-300 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => void load(range)}
            className="h-9 px-3.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
          <Link
            href="/admin/notifications?vertical=restaurant"
            className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#161332] to-[#4f28c9] text-[#f3d893] text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Bell className="w-3.5 h-3.5" /> Notify POS Outlets
          </Link>
        </div>
      </div>

      {!data ? (
        <div className="p-12 text-center text-sm text-slate-500">Loading POS intelligence...</div>
      ) : (
        <>
          {/* Platform KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-slate-400">
                POS Sales GMV <IndianRupee className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-2xl font-black text-slate-900 mt-1.5 tabular-nums">
                ₹{data.summary.totalPosRevenue.toLocaleString("en-IN")}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {data.summary.settledOrders} settled · AOV ₹{data.summary.avgOrderValue}
              </div>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-indigo-950 text-white p-5 shadow-md">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-amber-300">
                POS Subscription MRR <CreditCard className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black mt-1.5 tabular-nums">
                ₹{data.summary.posMrr.toLocaleString("en-IN")}
              </div>
              <div className="text-[11px] text-indigo-200 mt-1">
                {data.summary.paidOutletsCount} paid / {data.summary.outletsCount} total outlets
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-slate-400">
                Live Kitchen &amp; Tables <ChefHat className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-2xl font-black text-slate-900 mt-1.5 tabular-nums">
                {data.summary.activeTablesCount} <span className="text-sm font-semibold text-slate-400">tables</span>
              </div>
              <div className="text-[11px] text-amber-700 font-semibold mt-1">
                {data.summary.activeKotsCount} active KOTs preparing
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-slate-400">
                Guest Reviews &amp; Loyalty <Star className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-2xl font-black text-slate-900 mt-1.5 tabular-nums">
                {data.summary.avgRating || "—"}★
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {data.summary.reviewsCount} reviews · {data.summary.loyaltyMembersCount} members
              </div>
            </div>
          </div>

          {/* All Restaurant POS Outlets Control Table */}
          <section className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Store className="w-4 h-4 text-indigo-600" /> Restaurant Outlets &amp; Subscription Control
              </h2>
              <span className="text-xs font-semibold text-slate-400">
                {data.outlets.length} outlet(s)
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[780px] text-xs">
                <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                  <tr>
                    <th className="px-5 py-3">Outlet / Owner</th>
                    <th className="px-3 py-3">Subscription</th>
                    <th className="px-3 py-3">Setup</th>
                    <th className="px-3 py-3 text-right">Orders</th>
                    <th className="px-3 py-3 text-right">POS Sales</th>
                    <th className="px-5 py-3 text-right">Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.outlets.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                        No restaurant POS outlets registered yet.
                      </td>
                    </tr>
                  ) : (
                    data.outlets.map((o) => (
                      <tr key={o.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <div className="font-bold text-slate-900 flex items-center gap-1.5">
                            {o.businessName}
                            {o.isVerified && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {o.ownerName} · {o.ownerEmail || o.ownerPhone || "—"}
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              o.subscriptionStatus === "active"
                                ? "bg-emerald-50 text-emerald-700"
                                : o.subscriptionStatus === "past_due"
                                ? "bg-rose-50 text-rose-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {o.planName} · {o.subscriptionStatus}
                          </span>
                          {o.planPriceMonthly > 0 && (
                            <div className="text-[10.5px] text-slate-400 mt-0.5">
                              ₹{o.planPriceMonthly}/mo
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3.5 text-slate-600">
                          {o.menuItemsCount} dishes · {o.tablesCount} tables · {o.nfcCardsCount} QR/NFC
                        </td>
                        <td className="px-3 py-3.5 text-right font-bold tabular-nums text-slate-800">
                          {o.settledCount}
                        </td>
                        <td className="px-3 py-3.5 text-right font-extrabold tabular-nums text-indigo-700">
                          ₹{o.revenue.toLocaleString("en-IN")}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/admin/tenants?tenant=${o.id}`}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:border-indigo-300 font-bold text-slate-700"
                            >
                              Manage Plan
                            </Link>
                            <Link
                              href={`/admin/notifications?tenant=${o.id}`}
                              className="px-2.5 py-1 rounded-lg bg-slate-900 text-amber-300 font-bold hover:bg-indigo-900"
                            >
                              Notify
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Splits & Recent Orders */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <UtensilsCrossed className="w-3.5 h-3.5 text-indigo-600" /> Order Channels
                </h3>
                {Object.entries(data.byChannel).map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50">
                    <span className="font-bold text-slate-700">{k.replace("_", " ")}</span>
                    <span className="font-extrabold text-slate-900 tabular-nums">
                      {v.count} · ₹{v.revenue.toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>
              <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-600" /> Payment Modes
                </h3>
                {Object.keys(data.byPayment).length === 0 ? (
                  <p className="text-xs text-slate-400">No settled payments in range.</p>
                ) : (
                  Object.entries(data.byPayment).map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50">
                      <span className="font-bold uppercase text-slate-700">{k}</span>
                      <span className="font-extrabold text-emerald-700 tabular-nums">
                        {v.count} · ₹{v.revenue.toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h3 className="text-sm font-extrabold text-slate-900">Recent Platform POS Orders</h3>
              </div>
              <div className="divide-y divide-slate-100 max-h-[360px] overflow-y-auto">
                {data.recentOrders.length === 0 ? (
                  <p className="text-xs text-slate-400 p-8 text-center">No POS orders recorded yet.</p>
                ) : (
                  data.recentOrders.map((o) => (
                    <div key={o.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate">
                          {o.orderNo} · {o.businessName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {o.orderType.replace("_", " ")}
                          {o.tableLabel ? ` · ${o.tableLabel}` : ""} ·{" "}
                          {new Date(o.createdAt).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-extrabold text-indigo-700 tabular-nums">
                          ₹{o.grandTotal.toLocaleString("en-IN")}
                        </div>
                        <div className="text-[10px] font-bold uppercase text-slate-400">
                          {o.status}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
