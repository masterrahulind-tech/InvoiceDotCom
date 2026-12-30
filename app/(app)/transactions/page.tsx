"use client";

import { useMemo, useState } from "react";
import {
  Wallet,
  ArrowDownRight,
  ArrowUpRight,
  Search,
  Download,
  X,
  ArrowLeftRight,
  TrendingUp,
} from "lucide-react";
import { escapeCsvCell } from "@/lib/csv";

interface TxnRow {
  id: string;
  date: string;
  description: string;
  type: "in" | "out";
  category: string;
  amount: number;
}

const INITIAL_TXNS: TxnRow[] = [
  { id: "TXN-001", date: "03 Sep 2026", description: "Rent Received - Flat A-302", type: "in", category: "Rent", amount: 85000 },
  { id: "TXN-002", date: "02 Sep 2026", description: "Office Electricity Bill", type: "out", category: "Utility", amount: 4200 },
  { id: "TXN-003", date: "01 Sep 2026", description: "Brokerage - Shop 12", type: "in", category: "Commission", amount: 60000 },
  { id: "TXN-004", date: "28 Aug 2026", description: "Property Tax - Azure Heights", type: "out", category: "Tax", amount: 12500 },
  { id: "TXN-005", date: "25 Aug 2026", description: "Advance Booking - Villa Juhu", type: "in", category: "Advance", amount: 500000 },
];

export default function TransactionsPage() {
  const [txns, setTxns] = useState<TxnRow[]>(INITIAL_TXNS);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "in" | "out">("all");
  const [modalType, setModalType] = useState<"in" | "out" | null>(null);
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState("Rent");
  const [amount, setAmount] = useState("");

  const stats = useMemo(() => {
    const cashIn = txns.filter((t) => t.type === "in").reduce((s, t) => s + t.amount, 0);
    const cashOut = txns.filter((t) => t.type === "out").reduce((s, t) => s + t.amount, 0);
    const net = cashIn - cashOut;
    return { cashIn, cashOut, net, bankBalance: 2450000 + (net - 628300) };
  }, [txns]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return txns.filter((t) => {
      if (typeFilter !== "all" && t.type !== typeFilter) return false;
      if (q && !`${t.id} ${t.description} ${t.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [txns, search, typeFilter]);

  const handleRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!modalType || !desc.trim() || !Number.isFinite(num) || num <= 0) return;

    const newRow: TxnRow = {
      id: `TXN-${String(txns.length + 1).padStart(3, "0")}`,
      date: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
      description: desc.trim(),
      type: modalType,
      category,
      amount: num,
    };
    setTxns((prev) => [newRow, ...prev]);
    setModalType(null);
    setDesc("");
    setAmount("");
  };

  const exportCsv = () => {
    const csv = [
      ["ID", "Date", "Description", "Type", "Category", "Amount (INR)"],
      ...filtered.map((t) => [t.id, t.date, t.description, t.type === "in" ? "Money In" : "Money Out", t.category, String(t.amount)]),
    ]
      .map((r) => r.map((v) => escapeCsvCell(v)).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "transactions-ledger.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f1117] via-[#171b2d] to-[#1e1b4b] p-6 sm:p-7 text-white shadow-xl border border-white/10">
        <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-emerald-200 mb-2.5">
              <ArrowLeftRight className="w-3 h-3 text-emerald-300" /> Cashflow Ledger
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Transactions Ledger
            </h1>
            <p className="text-sm text-slate-300/90 mt-1">
              Monitor every inflow and outflow across rent, brokerage, taxes, and expenses.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4" /> Export
            </button>
            <button
              onClick={() => {
                setCategory("Utility");
                setModalType("out");
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/35 text-rose-100 text-xs sm:text-sm font-bold cursor-pointer"
            >
              <ArrowUpRight className="w-4 h-4" /> Money Out
            </button>
            <button
              onClick={() => {
                setCategory("Rent");
                setModalType("in");
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs sm:text-sm font-bold shadow-lg cursor-pointer"
            >
              <ArrowDownRight className="w-4 h-4 text-emerald-600" /> Money In
            </button>
          </div>
        </div>
      </section>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Cash In (Month)</p>
          <h2 className="text-2xl font-extrabold text-emerald-600 mt-1.5 tabular-nums">
            ₹{stats.cashIn.toLocaleString("en-IN")}
          </h2>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Cash Out (Month)</p>
          <h2 className="text-2xl font-extrabold text-rose-600 mt-1.5 tabular-nums">
            ₹{stats.cashOut.toLocaleString("en-IN")}
          </h2>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-indigo-200/80 shadow-sm bg-indigo-50/20">
          <p className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> Net Cashflow
          </p>
          <h2 className={`text-2xl font-extrabold mt-1.5 tabular-nums ${stats.net >= 0 ? "text-indigo-700" : "text-rose-600"}`}>
            {stats.net >= 0 ? "+" : "-"} ₹{Math.abs(stats.net).toLocaleString("en-IN")}
          </h2>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Est. Bank Balance</p>
          <h2 className="text-2xl font-extrabold text-slate-900 mt-1.5 tabular-nums">
            ₹{stats.bankBalance.toLocaleString("en-IN")}
          </h2>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 bg-slate-50/60">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search description, ID, or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 pl-10 pr-4 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div className="inline-flex p-1 rounded-xl bg-slate-200/60 self-start sm:self-auto">
            {[
              { id: "all" as const, label: "All Entries" },
              { id: "in" as const, label: "Money In" },
              { id: "out" as const, label: "Money Out" },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTypeFilter(t.id)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  typeFilter === t.id ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="bg-white border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-5">Date &amp; ID</th>
                <th className="py-3.5 px-4">Description</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((txn) => (
                <tr key={txn.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-4 px-5">
                    <p className="text-sm font-bold text-slate-900">{txn.date}</p>
                    <p className="text-[11px] font-mono text-slate-400">{txn.id}</p>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          txn.type === "in" ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                        }`}
                      >
                        {txn.type === "in" ? (
                          <ArrowDownRight className="w-4 h-4" />
                        ) : (
                          <ArrowUpRight className="w-4 h-4" />
                        )}
                      </div>
                      <p className="text-sm font-semibold text-slate-800">{txn.description}</p>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200/80">
                      {txn.category}
                    </span>
                  </td>
                  <td
                    className={`py-4 px-5 text-sm font-black text-right tabular-nums ${
                      txn.type === "in" ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {txn.type === "in" ? "+" : "-"} ₹{txn.amount.toLocaleString("en-IN")}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-sm text-slate-400">
                    <Wallet className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    No transactions match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Modal */}
      {modalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setModalType(null)} />
          <div className="relative z-10 w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <h3 className="text-base font-extrabold text-slate-900">
                Record {modalType === "in" ? "Money In" : "Money Out"}
              </h3>
              <button
                onClick={() => setModalType(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-200/60 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleRecord} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Description *</label>
                <input
                  type="text"
                  required
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder={modalType === "in" ? "e.g. Rent received - Flat B-201" : "e.g. Maintenance fee"}
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Rent">Rent</option>
                    <option value="Commission">Commission</option>
                    <option value="Advance">Advance</option>
                    <option value="Utility">Utility</option>
                    <option value="Tax">Tax</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="10000"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm font-bold focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 rounded-xl text-white text-sm font-bold shadow-md cursor-pointer ${
                    modalType === "in" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-rose-600 hover:bg-rose-700"
                  }`}
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
