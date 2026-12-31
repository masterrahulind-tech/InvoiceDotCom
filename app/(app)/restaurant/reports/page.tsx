"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BarChart3, Flame, Gift, Receipt, Star, TrendingUp } from "lucide-react";

interface ReportData {
  range: string;
  summary: {
    ordersCount: number;
    kotsCount: number;
    totalRevenue: number;
    totalTax: number;
    totalDiscounts: number;
    totalLoyaltyDiscount: number;
    totalLoyaltyPointsIssued: number;
    totalExpenses: number;
    netProfit: number;
    avgOrderValue: number;
    avgRating: number;
    reviewsCount: number;
    googleRedirects: number;
  };
  byType: Record<string, { count: number; revenue: number }>;
  byPayment: Record<string, { count: number; revenue: number }>;
  topDishes: Array<{ name: string; qty: number; revenue: number }>;
  hourly: Array<{ hour: number; revenue: number; orders: number }>;
}

export default function RestaurantReportsPage() {
  const [range, setRange] = useState("30d");
  const [data, setData] = useState<ReportData | null>(null);

  useEffect(() => {
    fetch(`/api/restaurant/reports?range=${range}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d));
  }, [range]);

  const maxHourly = Math.max(1, ...(data?.hourly.map((h) => h.revenue) || [1]));

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#e6e0d4]">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-2xl bg-[#100f23] text-[#f3d893] flex items-center justify-center shadow-sm">
            <BarChart3 className="w-5 h-5" />
          </span>
          <div>
            <h1 className="font-heading text-xl font-extrabold text-[#100f23] leading-tight">
              Performance Reports
            </h1>
            <p className="text-[11px] font-semibold text-[#7a7468]">
              Revenue, profit, top dishes, loyalty &amp; guest reviews
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-[#f3f0e9] border border-[#e6e0d4]">
            {[
              { id: "today", label: "Today" },
              { id: "7d", label: "7D" },
              { id: "30d", label: "30D" },
              { id: "all", label: "All" },
            ].map((r) => (
              <button
                key={r.id}
                onClick={() => setRange(r.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  range === r.id ? "bg-[#100f23] text-[#f3d893]" : "text-[#5a5449]"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <Link
            href="/invoices"
            className="h-9 px-3.5 rounded-xl border border-[#dfd9cb] bg-white hover:border-[#4f28c9] text-[#100f23] text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Receipt className="w-3.5 h-3.5 text-[#c99b3b]" /> GST Invoices →
          </Link>
        </div>
      </div>

      {!data ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading analytics...</div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200">
              <div className="text-[11px] font-bold uppercase text-slate-400">Revenue</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">
                ₹{data.summary.totalRevenue.toLocaleString("en-IN")}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {data.summary.ordersCount} orders · AOV ₹{data.summary.avgOrderValue.toFixed(0)}
              </div>
            </div>
            <div className="bg-emerald-50 rounded-2xl p-5 border border-emerald-200">
              <div className="text-[11px] font-bold uppercase text-emerald-700 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" /> Net Profit
              </div>
              <div className="text-2xl font-extrabold text-emerald-700 mt-1">
                ₹{data.summary.netProfit.toLocaleString("en-IN")}
              </div>
              <div className="text-[11px] text-emerald-700/80 mt-1">
                Expenses: ₹{data.summary.totalExpenses.toLocaleString("en-IN")}
              </div>
            </div>
            <div className="bg-violet-50 rounded-2xl p-5 border border-violet-200">
              <div className="text-[11px] font-bold uppercase text-[#6730e3] flex items-center gap-1">
                <Gift className="w-3.5 h-3.5" /> Loyalty Impact
              </div>
              <div className="text-2xl font-extrabold text-[#6730e3] mt-1">
                ₹{data.summary.totalLoyaltyDiscount.toLocaleString("en-IN")}
              </div>
              <div className="text-[11px] text-violet-700 mt-1">
                +{data.summary.totalLoyaltyPointsIssued.toFixed(0)} pts issued
              </div>
            </div>
            <div className="bg-amber-50 rounded-2xl p-5 border border-amber-200">
              <div className="text-[11px] font-bold uppercase text-amber-700 flex items-center gap-1">
                <Star className="w-3.5 h-3.5" /> Avg Rating
              </div>
              <div className="text-2xl font-extrabold text-amber-700 mt-1">
                {data.summary.avgRating || "—"} ★
              </div>
              <div className="text-[11px] text-amber-700/80 mt-1">
                {data.summary.googleRedirects} sent to Google
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="font-heading text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Flame className="w-4 h-4 text-orange-500" /> Top Selling Dishes
              </h2>
              {data.topDishes.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No settled orders in this range yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.topDishes.map((d, i) => (
                    <div key={d.name} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="font-bold text-slate-800">
                        {i + 1}. {d.name}
                      </span>
                      <span className="font-extrabold text-[#6730e3] tabular-nums">
                        {d.qty} sold · ₹{d.revenue.toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="font-heading text-base font-extrabold text-slate-900">
                Hourly Peak Sales
              </h2>
              <div className="flex items-end gap-1.5 h-44 pt-4">
                {data.hourly.map((h) => (
                  <div key={h.hour} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                    <div
                      title={`${h.hour}:00 — ₹${h.revenue.toFixed(0)} (${h.orders} orders)`}
                      className="w-full rounded-t-md bg-gradient-to-t from-[#6730e3] to-[#38bdf8] min-h-[4px]"
                      style={{ height: `${Math.max(3, Math.round((h.revenue / maxHourly) * 100))}%` }}
                    />
                    <span className="text-[9px] font-bold text-slate-400">{h.hour}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
              <h2 className="font-heading text-base font-extrabold text-slate-900">Order Channel Split</h2>
              {Object.entries(data.byType).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between text-xs p-3 rounded-xl bg-slate-50">
                  <span className="font-bold text-slate-700">{k.replace("_", " ")}</span>
                  <span className="font-extrabold text-slate-900 tabular-nums">
                    {v.count} orders · ₹{v.revenue.toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
              <h2 className="font-heading text-base font-extrabold text-slate-900">Payment Mode Split</h2>
              {Object.keys(data.byPayment).length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No payments recorded yet.</p>
              ) : (
                Object.entries(data.byPayment).map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between text-xs p-3 rounded-xl bg-slate-50">
                    <span className="font-bold uppercase text-slate-700">{k}</span>
                    <span className="font-extrabold text-emerald-700 tabular-nums">
                      {v.count} bills · ₹{v.revenue.toLocaleString("en-IN")}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
