"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Download,
  Flame,
  Gift,
  Landmark,
  Receipt,
  Search,
  Star,
  TrendingUp,
} from "lucide-react";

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

interface LedgerEntry {
  id: string;
  timestamp: string;
  refNo: string;
  entryType: "CREDIT" | "DEBIT";
  particulars: string;
  subText: string;
  mode: string;
  cashAmount: number;
  upiAmount: number;
  cardAmount: number;
  credit: number;
  debit: number;
  balance: number;
}

interface LedgerData {
  summary: {
    totalCredits: number;
    totalDebits: number;
    netBalance: number;
    totalCashIn: number;
    totalUpiIn: number;
    totalCardIn: number;
    entriesCount: number;
  };
  entries: LedgerEntry[];
}

const MODE_BADGE: Record<string, string> = {
  cash: "bg-emerald-50 text-emerald-700 border-emerald-200",
  upi: "bg-[#f3f0ff] text-[#4f28c9] border-[#d8ccfa]",
  card: "bg-blue-50 text-blue-700 border-blue-200",
  split: "bg-[#faf3e0] text-[#8a6510] border-[#d4a84b]/50",
  bank: "bg-slate-100 text-slate-700 border-slate-200",
};

export default function RestaurantReportsPage() {
  const [tab, setTab] = useState<"analytics" | "ledger">("analytics");
  const [range, setRange] = useState("30d");
  const [data, setData] = useState<ReportData | null>(null);

  // Payment Ledger filters
  const [modeFilter, setModeFilter] = useState<"all" | "cash" | "upi" | "card" | "split">("all");
  const [ledgerSearch, setLedgerSearch] = useState("");
  const [includeExpenses, setIncludeExpenses] = useState(true);
  const [ledger, setLedger] = useState<LedgerData | null>(null);

  const loadAnalytics = useCallback(async () => {
    const res = await fetch(`/api/restaurant/reports?range=${range}`, { cache: "no-store" });
    if (res.ok) setData(await res.json());
  }, [range]);

  const loadLedger = useCallback(async () => {
    const params = new URLSearchParams({
      range,
      mode: modeFilter,
      expenses: String(includeExpenses),
      ...(ledgerSearch.trim() ? { q: ledgerSearch.trim() } : {}),
    });
    const res = await fetch(`/api/restaurant/ledger?${params.toString()}`, { cache: "no-store" });
    if (res.ok) setLedger(await res.json());
  }, [range, modeFilter, includeExpenses, ledgerSearch]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadAnalytics();
      void loadLedger();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadAnalytics, loadLedger]);

  const exportLedgerCsv = () => {
    if (!ledger) return;
    const rows = [
      ["Date & Time", "Ref #", "Type", "Particulars", "Details", "Mode", "Credit (INR)", "Debit (INR)", "Running Balance (INR)"],
      ...ledger.entries.map((e) => [
        new Date(e.timestamp).toLocaleString("en-IN"),
        e.refNo,
        e.entryType,
        e.particulars,
        e.subText,
        e.mode.toUpperCase(),
        e.credit.toFixed(2),
        e.debit.toFixed(2),
        e.balance.toFixed(2),
      ]),
    ];
    const csv = rows
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `idc-payment-ledger-${range}-${modeFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const maxHourly = Math.max(1, ...(data?.hourly.map((h) => h.revenue) || [1]));

  return (
    <div className="space-y-5">
      {/* Compact Royal Header + Range + Analytics/Ledger Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#e6e0d4]">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-2xl bg-[#100f23] text-[#f3d893] flex items-center justify-center shadow-sm">
            {tab === "ledger" ? <Landmark className="w-5 h-5" /> : <BarChart3 className="w-5 h-5" />}
          </span>
          <div>
            <h1 className="font-heading text-xl font-extrabold text-[#100f23] leading-tight">
              Reports &amp; Payment Ledger
            </h1>
            <p className="text-[11px] font-semibold text-[#7a7468]">
              Sales analytics, top dishes &amp; bank-statement Cash / UPI / Card passbook
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-[#f3f0e9] border border-[#e6e0d4]">
            <button
              onClick={() => setTab("analytics")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                tab === "analytics" ? "bg-[#100f23] text-[#f3d893]" : "text-[#5a5449]"
              }`}
            >
              Analytics
            </button>
            <button
              onClick={() => setTab("ledger")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                tab === "ledger" ? "bg-[#100f23] text-[#f3d893]" : "text-[#5a5449]"
              }`}
            >
              Payment Ledger
            </button>
          </div>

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

      {tab === "analytics" ? (
        !data ? (
          <div className="py-12 text-center text-sm text-[#7a7468]">Loading analytics...</div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-5 border border-[#e6e0d4]">
                <div className="text-[11px] font-bold uppercase text-[#7a7468]">Revenue</div>
                <div className="text-2xl font-extrabold text-[#100f23] mt-1 tabular-nums">
                  ₹{data.summary.totalRevenue.toLocaleString("en-IN")}
                </div>
                <div className="text-[11px] text-[#7a7468] mt-1">
                  {data.summary.ordersCount} orders · AOV ₹{data.summary.avgOrderValue.toFixed(0)}
                </div>
              </div>
              <div className="bg-emerald-50 rounded-2xl p-5 border border-emerald-200">
                <div className="text-[11px] font-bold uppercase text-emerald-700 flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" /> Net Profit
                </div>
                <div className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">
                  ₹{data.summary.netProfit.toLocaleString("en-IN")}
                </div>
                <div className="text-[11px] text-emerald-700/80 mt-1">
                  Expenses: ₹{data.summary.totalExpenses.toLocaleString("en-IN")}
                </div>
              </div>
              <div className="bg-[#f3f0ff] rounded-2xl p-5 border border-[#d8ccfa]">
                <div className="text-[11px] font-bold uppercase text-[#4f28c9] flex items-center gap-1">
                  <Gift className="w-3.5 h-3.5" /> Loyalty Impact
                </div>
                <div className="text-2xl font-extrabold text-[#4f28c9] mt-1 tabular-nums">
                  ₹{data.summary.totalLoyaltyDiscount.toLocaleString("en-IN")}
                </div>
                <div className="text-[11px] text-[#4f28c9]/80 mt-1">
                  +{data.summary.totalLoyaltyPointsIssued.toFixed(0)} pts issued
                </div>
              </div>
              <div className="bg-[#faf3e0] rounded-2xl p-5 border border-[#d4a84b]/50">
                <div className="text-[11px] font-bold uppercase text-[#8a6510] flex items-center gap-1">
                  <Star className="w-3.5 h-3.5" /> Avg Rating
                </div>
                <div className="text-2xl font-extrabold text-[#8a6510] mt-1">
                  {data.summary.avgRating || "—"} ★
                </div>
                <div className="text-[11px] text-[#8a6510]/80 mt-1">
                  {data.summary.googleRedirects} sent to Google
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white rounded-2xl border border-[#e6e0d4] p-6 space-y-4">
                <h2 className="font-heading text-base font-extrabold text-[#100f23] flex items-center gap-2">
                  <Flame className="w-4 h-4 text-orange-500" /> Top Selling Dishes
                </h2>
                {data.topDishes.length === 0 ? (
                  <p className="text-xs text-[#7a7468] py-6 text-center">
                    No settled orders in this range yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {data.topDishes.map((d, i) => (
                      <div
                        key={d.name}
                        className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-[#fbfaf7] border border-[#ece7dc]"
                      >
                        <span className="font-bold text-[#100f23]">
                          {i + 1}. {d.name}
                        </span>
                        <span className="font-extrabold text-[#4f28c9] tabular-nums">
                          {d.qty} sold · ₹{d.revenue.toLocaleString("en-IN")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-[#e6e0d4] p-6 space-y-4">
                <h2 className="font-heading text-base font-extrabold text-[#100f23]">
                  Hourly Peak Sales
                </h2>
                <div className="flex items-end gap-1.5 h-44 pt-4">
                  {data.hourly.map((h) => (
                    <div
                      key={h.hour}
                      className="flex-1 flex flex-col items-center gap-1 h-full justify-end"
                    >
                      <div
                        title={`${h.hour}:00 — ₹${h.revenue.toFixed(0)} (${h.orders} orders)`}
                        className="w-full rounded-t-md bg-gradient-to-t from-[#100f23] via-[#4f28c9] to-[#c99b3b] min-h-[4px]"
                        style={{
                          height: `${Math.max(3, Math.round((h.revenue / maxHourly) * 100))}%`,
                        }}
                      />
                      <span className="text-[9px] font-bold text-[#7a7468]">{h.hour}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="bg-white rounded-2xl border border-[#e6e0d4] p-6 space-y-3">
                <h2 className="font-heading text-base font-extrabold text-[#100f23]">
                  Order Channel Split
                </h2>
                {Object.entries(data.byType).map(([k, v]) => (
                  <div
                    key={k}
                    className="flex items-center justify-between text-xs p-3 rounded-xl bg-[#fbfaf7]"
                  >
                    <span className="font-bold text-[#322f47]">{k.replace("_", " ")}</span>
                    <span className="font-extrabold text-[#100f23] tabular-nums">
                      {v.count} orders · ₹{v.revenue.toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>
              <div className="bg-white rounded-2xl border border-[#e6e0d4] p-6 space-y-3">
                <h2 className="font-heading text-base font-extrabold text-[#100f23]">
                  Payment Mode Split
                </h2>
                {Object.keys(data.byPayment).length === 0 ? (
                  <p className="text-xs text-[#7a7468] py-4 text-center">
                    No payments recorded yet.
                  </p>
                ) : (
                  Object.entries(data.byPayment).map(([k, v]) => (
                    <div
                      key={k}
                      className="flex items-center justify-between text-xs p-3 rounded-xl bg-[#fbfaf7]"
                    >
                      <span className="font-bold uppercase text-[#322f47]">{k}</span>
                      <span className="font-extrabold text-emerald-700 tabular-nums">
                        {v.count} bills · ₹{v.revenue.toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )
      ) : !ledger ? (
        <div className="py-12 text-center text-sm text-[#7a7468]">Loading payment ledger...</div>
      ) : (
        /* PREMIUM BANK-STATEMENT PAYMENT LEDGER */
        <div className="space-y-4">
          {/* Statement KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
            <div className="rounded-2xl bg-gradient-to-br from-[#100f23] to-[#311b92] text-white p-4 shadow-md">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#f3d893]">
                Net Balance
              </div>
              <div className="font-heading text-xl font-extrabold mt-1 tabular-nums">
                ₹{ledger.summary.netBalance.toLocaleString("en-IN")}
              </div>
              <div className="text-[10.5px] text-indigo-200 mt-0.5">
                {ledger.summary.entriesCount} entries
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-[#e6e0d4] p-4">
              <div className="text-[10px] font-bold uppercase text-[#7a7468]">Total Credits (+)</div>
              <div className="font-heading text-xl font-extrabold text-emerald-700 mt-1 tabular-nums">
                ₹{ledger.summary.totalCredits.toLocaleString("en-IN")}
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-[#e6e0d4] p-4">
              <div className="text-[10px] font-bold uppercase text-[#7a7468]">Cash in Drawer</div>
              <div className="font-heading text-xl font-extrabold text-[#100f23] mt-1 tabular-nums">
                ₹{ledger.summary.totalCashIn.toLocaleString("en-IN")}
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-[#e6e0d4] p-4">
              <div className="text-[10px] font-bold uppercase text-[#7a7468]">UPI QR Settled</div>
              <div className="font-heading text-xl font-extrabold text-[#4f28c9] mt-1 tabular-nums">
                ₹{ledger.summary.totalUpiIn.toLocaleString("en-IN")}
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-[#e6e0d4] p-4">
              <div className="text-[10px] font-bold uppercase text-[#7a7468]">Debits / Expenses (-)</div>
              <div className="font-heading text-xl font-extrabold text-rose-600 mt-1 tabular-nums">
                ₹{ledger.summary.totalDebits.toLocaleString("en-IN")}
              </div>
            </div>
          </div>

          {/* Filter & Export Bar */}
          <div className="bg-white rounded-2xl border border-[#e6e0d4] p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["all", "cash", "upi", "card", "split"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setModeFilter(m)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold uppercase cursor-pointer border transition ${
                    modeFilter === m
                      ? "bg-[#100f23] text-[#f3d893] border-[#100f23]"
                      : "bg-[#fbfaf7] text-[#5a5449] border-[#dfd9cb] hover:border-[#4f28c9]"
                  }`}
                >
                  {m === "all" ? "All Modes" : m}
                </button>
              ))}
              <label className="ml-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#5a5449] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeExpenses}
                  onChange={(e) => setIncludeExpenses(e.target.checked)}
                  className="accent-[#4f28c9]"
                />
                Include Expenses
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-56">
                <Search className="w-3.5 h-3.5 text-[#7a7468] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search guest, phone, bill #..."
                  value={ledgerSearch}
                  onChange={(e) => setLedgerSearch(e.target.value)}
                  className="w-full h-9 pl-8 pr-3 rounded-xl border border-[#dfd9cb] text-xs focus:border-[#4f28c9] focus:outline-none"
                />
              </div>
              <button
                onClick={exportLedgerCsv}
                className="h-9 px-3.5 rounded-xl bg-gradient-to-r from-[#161332] to-[#4f28c9] text-[#f3d893] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export Statement
              </button>
            </div>
          </div>

          {/* Bank Statement Table */}
          <div className="bg-white rounded-3xl border border-[#e6e0d4] overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[780px] text-xs">
                <thead className="bg-[#faf8f4] border-b border-[#e6e0d4] text-[10px] font-extrabold uppercase tracking-wider text-[#7a7468]">
                  <tr>
                    <th className="px-5 py-3.5">Date &amp; Time</th>
                    <th className="px-3 py-3.5">Ref #</th>
                    <th className="px-3 py-3.5">Particulars</th>
                    <th className="px-3 py-3.5">Mode</th>
                    <th className="px-3 py-3.5 text-right">Credit (+)</th>
                    <th className="px-3 py-3.5 text-right">Debit (-)</th>
                    <th className="px-5 py-3.5 text-right">Running Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f3f0e9]">
                  {ledger.entries.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-12 text-center text-[#7a7468]">
                        No transactions match this filter.
                      </td>
                    </tr>
                  ) : (
                    ledger.entries.map((row) => (
                      <tr key={row.id} className="hover:bg-[#fbfaf7] transition-colors">
                        <td className="px-5 py-3.5 whitespace-nowrap text-[#5a5449] tabular-nums">
                          {new Date(row.timestamp).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="px-3 py-3.5 font-mono font-bold text-[#100f23]">
                          {row.refNo}
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="font-bold text-[#100f23]">{row.particulars}</div>
                          <div className="text-[11px] text-[#7a7468]">{row.subText}</div>
                        </td>
                        <td className="px-3 py-3.5">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-md border text-[10px] font-extrabold uppercase ${
                              MODE_BADGE[row.mode] || MODE_BADGE.bank
                            }`}
                          >
                            {row.mode}
                          </span>
                          {row.mode === "split" && (
                            <div className="text-[10px] text-[#7a7468] mt-0.5 tabular-nums">
                              Cash ₹{row.cashAmount.toFixed(0)} + UPI ₹{row.upiAmount.toFixed(0)}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3.5 text-right font-extrabold text-emerald-700 tabular-nums">
                          {row.credit > 0 ? `+₹${row.credit.toLocaleString("en-IN")}` : "—"}
                        </td>
                        <td className="px-3 py-3.5 text-right font-extrabold text-rose-600 tabular-nums">
                          {row.debit > 0 ? `-₹${row.debit.toLocaleString("en-IN")}` : "—"}
                        </td>
                        <td className="px-5 py-3.5 text-right font-extrabold text-[#100f23] tabular-nums">
                          ₹{row.balance.toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
