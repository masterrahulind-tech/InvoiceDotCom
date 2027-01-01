"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { PageHeroBanner } from "@/components/PageHeroBanner";
import {
  Wallet,
  ArrowDownRight,
  ArrowUpRight,
  Search,
  Download,
  X,
  ArrowLeftRight,
  TrendingUp,
  Edit3,
  Trash2,
} from "lucide-react";
import { escapeCsvCell } from "@/lib/csv";

interface TxnRow {
  id: string;
  txnDate: string;
  description: string;
  type: "in" | "out";
  category: string;
  amount: number;
}

export default function TransactionsPage() {
  const [txns, setTxns] = useState<TxnRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "in" | "out">("all");
  const [modalType, setModalType] = useState<"in" | "out" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState("Rent");
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);

  const loadTxns = useCallback(async () => {
    try {
      const res = await fetch("/api/transactions", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setTxns(data.transactions || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTxns();
  }, [loadTxns]);

  const stats = useMemo(() => {
    const cashIn = txns.filter((t) => t.type === "in").reduce((s, t) => s + t.amount, 0);
    const cashOut = txns.filter((t) => t.type === "out").reduce((s, t) => s + t.amount, 0);
    const net = cashIn - cashOut;
    return { cashIn, cashOut, net };
  }, [txns]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return txns.filter((t) => {
      if (typeFilter !== "all" && t.type !== typeFilter) return false;
      if (q && !`${t.id} ${t.description} ${t.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [txns, search, typeFilter]);

  const openCreate = (type: "in" | "out") => {
    setEditingId(null);
    setModalType(type);
    setDesc("");
    setCategory(type === "in" ? "Rent" : "Expense");
    setAmount("");
  };

  const openEdit = (t: TxnRow) => {
    setEditingId(t.id);
    setModalType(t.type);
    setDesc(t.description);
    setCategory(t.category);
    setAmount(String(t.amount));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!modalType || !desc.trim() || !Number.isFinite(num) || num <= 0) return;

    setSaving(true);
    try {
      const res = await fetch("/api/transactions", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          description: desc.trim(),
          type: modalType,
          category,
          amount: num,
        }),
      });
      if (res.ok) {
        setModalType(null);
        setEditingId(null);
        setDesc("");
        setAmount("");
        await loadTxns();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/transactions?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) await loadTxns();
  };

  const exportCsv = () => {
    const csv = [
      ["ID", "Date", "Description", "Type", "Category", "Amount (INR)"],
      ...filtered.map((t) => [
        t.id,
        new Date(t.txnDate).toLocaleDateString("en-IN"),
        t.description,
        t.type === "in" ? "Money In" : "Money Out",
        t.category,
        String(t.amount),
      ]),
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
      <PageHeroBanner
        badge="Cashflow Ledger"
        badgeIcon={<ArrowLeftRight className="w-3 h-3" />}
        title="Transactions Ledger"
        titleIcon={<ArrowLeftRight className="w-4.5 h-4.5" />}
        subtitle="Monitor every inflow and outflow across rent, brokerage, taxes, and expenses."
        actions={
          <>
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white cursor-pointer"
            >
              <Download className="w-4 h-4" /> Export
            </button>
            <button
              onClick={() => openCreate("out")}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold text-white cursor-pointer"
            >
              <ArrowUpRight className="w-4 h-4 text-rose-300" /> Money Out
            </button>
            <button
              onClick={() => openCreate("in")}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold shadow-lg cursor-pointer"
            >
              <ArrowDownRight className="w-4 h-4 text-emerald-600" /> Money In
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Cash In</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1.5">
            ₹{stats.cashIn.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Cash Out</p>
          <p className="text-2xl font-extrabold text-rose-600 mt-1.5">
            ₹{stats.cashOut.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-indigo-500" /> Net Cashflow
          </p>
          <p className="text-2xl font-extrabold text-[#6730e3] mt-1.5">
            {stats.net >= 0 ? "+" : "-"} ₹{Math.abs(stats.net).toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search description, ID, or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-200/80 text-sm focus:outline-none focus:border-indigo-400 focus:bg-white"
          />
        </div>
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl shrink-0">
          {(["all", "in", "out"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                typeFilter === t ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {t === "all" ? "All Entries" : t === "in" ? "Money In" : "Money Out"}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-200/70">
            <tr>
              <th className="px-5 py-3.5">Date</th>
              <th className="px-4 py-3.5">Description</th>
              <th className="px-4 py-3.5">Category</th>
              <th className="px-5 py-3.5 text-right">Amount</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-6 py-10 text-center text-xs text-slate-400">
                  Loading transactions...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-slate-400 text-sm">
                  <Wallet className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  No transactions recorded yet. Click &ldquo;Money In&rdquo; or &ldquo;Money Out&rdquo; to start.
                </td>
              </tr>
            ) : (
              filtered.map((txn) => (
                <tr key={txn.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-5 py-4">
                    <div className="font-bold text-slate-900">
                      {new Date(txn.txnDate).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                          txn.type === "in" ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                        }`}
                      >
                        {txn.type === "in" ? (
                          <ArrowDownRight className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </span>
                      <span className="font-bold text-slate-900">{txn.description}</span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                      {txn.category}
                    </span>
                  </td>
                  <td
                    className={`px-5 py-4 text-right font-extrabold ${
                      txn.type === "in" ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {txn.type === "in" ? "+" : "-"} ₹{txn.amount.toLocaleString("en-IN")}
                  </td>
                  <td className="px-4 py-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(txn)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                        title="Edit"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(txn.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingId
                  ? "Edit Transaction"
                  : modalType === "in"
                  ? "Record Money In"
                  : "Record Money Out"}
              </h3>
              <button
                type="button"
                onClick={() => setModalType(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Description *</label>
                <input
                  type="text"
                  required
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="e.g. Booking Advance or Office Expense"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="Rent">Rent</option>
                    <option value="Commission">Commission</option>
                    <option value="Advance">Advance</option>
                    <option value="Sales">Sales</option>
                    <option value="Expense">Expense</option>
                    <option value="Utility">Utility</option>
                    <option value="Tax">Tax</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Amount (₹) *</label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="25000"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className={`px-5 py-2 rounded-xl text-xs font-bold text-white shadow-md cursor-pointer ${
                    modalType === "in" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-rose-600 hover:bg-rose-700"
                  }`}
                >
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Save Entry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
