"use client";

import { useMemo, useState } from "react";
import {
  FilePieChart,
  CheckCircle2,
  Clock,
  Search,
  TrendingUp,
  Download,
  Check,
} from "lucide-react";
import { escapeCsvCell } from "@/lib/csv";

interface CommissionRow {
  id: string;
  property: string;
  client: string;
  type: string;
  amount: number;
  status: "Paid" | "Pending" | "Processing";
  date: string;
}

const INITIAL_COMMISSIONS: CommissionRow[] = [
  { id: "COM-101", property: "Flat A-302", client: "Rahul M.", type: "Rent Brokerage", amount: 42500, status: "Paid", date: "02 Sep 2026" },
  { id: "COM-102", property: "Shop 12 Linking Rd", client: "Amit Singh", type: "Rent Brokerage", amount: 60000, status: "Paid", date: "28 Aug 2026" },
  { id: "COM-103", property: "Studio Powai", client: "Neha K.", type: "Sale Commission (2%)", amount: 170000, status: "Pending", date: "15 Sep 2026" },
  { id: "COM-104", property: "Villa Juhu", client: "Vikram P.", type: "Sale Commission (1%)", amount: 1250000, status: "Processing", date: "30 Sep 2026" },
];

export default function CommissionsPage() {
  const [rows, setRows] = useState<CommissionRow[]>(INITIAL_COMMISSIONS);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | "Paid" | "Processing" | "Pending">("All");

  const stats = useMemo(() => {
    const paid = rows.filter((r) => r.status === "Paid").reduce((s, r) => s + r.amount, 0);
    const pending = rows.filter((r) => r.status !== "Paid").reduce((s, r) => s + r.amount, 0);
    return { paid, pending, total: paid + pending };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((c) => {
      if (statusFilter !== "All" && c.status !== statusFilter) return false;
      if (q && !`${c.id} ${c.property} ${c.client} ${c.type}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [rows, search, statusFilter]);

  const markPaid = (id: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status: "Paid" } : r)));
  };

  const exportCsv = () => {
    const csv = [
      ["ID", "Property", "Client", "Type", "Date", "Status", "Amount (INR)"],
      ...filtered.map((c) => [c.id, c.property, c.client, c.type, c.date, c.status, String(c.amount)]),
    ]
      .map((r) => r.map((v) => escapeCsvCell(v)).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "commissions-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f1117] via-[#171b2d] to-[#1e1b4b] p-6 sm:p-7 text-white shadow-xl border border-white/10">
        <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-fuchsia-500/20 blur-3xl" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-fuchsia-200 mb-2.5">
              <FilePieChart className="w-3 h-3 text-fuchsia-300" /> Brokerage Intelligence
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2.5">
              Commission Tracker
            </h1>
            <p className="text-sm text-slate-300/90 mt-1">
              Track earned brokerage, pending payouts, and sales commissions across all deals.
            </p>
          </div>
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs sm:text-sm font-bold shadow-lg transition-all cursor-pointer self-start sm:self-auto"
          >
            <Download className="w-4 h-4 text-[#6730e3]" /> Export CSV
          </button>
        </div>
      </section>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center justify-between gap-4 hover:shadow-md transition-shadow">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Earned (Paid)</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-emerald-600 mt-1 tabular-nums">
              ₹{stats.paid.toLocaleString("en-IN")}
            </h2>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center justify-between gap-4 hover:shadow-md transition-shadow">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Pending / Processing</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-amber-600 mt-1 tabular-nums">
              ₹{stats.pending.toLocaleString("en-IN")}
            </h2>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6" />
          </div>
        </div>
        <div className="bg-gradient-to-br from-[#6730e3] to-[#2563eb] rounded-2xl p-5 shadow-lg shadow-indigo-500/20 text-white flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold text-indigo-100 uppercase tracking-wider">Total Pipeline</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1 tabular-nums">
              ₹{stats.total.toLocaleString("en-IN")}
            </h2>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
            <TrendingUp className="w-6 h-6 text-white" />
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 bg-slate-50/60">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by ID, property, or client..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 pl-10 pr-4 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div className="inline-flex p-1 rounded-xl bg-slate-200/60 self-start sm:self-auto">
            {(["All", "Paid", "Processing", "Pending"] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === st ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-white border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-5">ID</th>
                <th className="py-3.5 px-4">Property &amp; Client</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Expected Date</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Amount</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((com) => (
                <tr key={com.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-4 px-5 text-xs font-mono font-bold text-[#6730e3]">{com.id}</td>
                  <td className="py-4 px-4">
                    <p className="text-sm font-bold text-slate-900">{com.property}</p>
                    <p className="text-xs text-slate-500">{com.client}</p>
                  </td>
                  <td className="py-4 px-4 text-xs text-slate-600 font-medium">{com.type}</td>
                  <td className="py-4 px-4 text-xs text-slate-600">{com.date}</td>
                  <td className="py-4 px-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                        com.status === "Paid"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : com.status === "Processing"
                          ? "bg-blue-50 text-blue-700 border-blue-200"
                          : "bg-amber-50 text-amber-700 border-amber-200"
                      }`}
                    >
                      {com.status}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-sm font-black text-slate-900 text-right tabular-nums">
                    ₹{com.amount.toLocaleString("en-IN")}
                  </td>
                  <td className="py-4 px-5 text-right">
                    {com.status !== "Paid" ? (
                      <button
                        onClick={() => markPaid(com.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> Mark Paid
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-slate-400">Settled</span>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-slate-400">
                    <FilePieChart className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    No commissions match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
