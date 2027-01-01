"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FilePieChart,
  CheckCircle2,
  Clock,
  Search,
  TrendingUp,
  Download,
  Check,
  Plus,
  Edit3,
  Trash2,
  X,
} from "lucide-react";
import { escapeCsvCell } from "@/lib/csv";

interface CommissionRow {
  id: string;
  property: string;
  client: string;
  type: string;
  amount: number;
  status: "Paid" | "Pending" | "Processing";
  dealDate: string;
}

export default function CommissionsPage() {
  const [rows, setRows] = useState<CommissionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | "Paid" | "Processing" | "Pending">("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    property: "",
    client: "",
    type: "Sale Commission",
    amount: "",
    status: "Pending" as "Paid" | "Processing" | "Pending",
  });
  const [saving, setSaving] = useState(false);

  const loadCommissions = useCallback(async () => {
    try {
      const res = await fetch("/api/commissions", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setRows(data.commissions || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCommissions();
  }, [loadCommissions]);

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

  const markPaid = async (id: string) => {
    const res = await fetch("/api/commissions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "Paid" }),
    });
    if (res.ok) await loadCommissions();
  };

  const openCreate = () => {
    setEditingId(null);
    setForm({ property: "", client: "", type: "Sale Commission", amount: "", status: "Pending" });
    setModalOpen(true);
  };

  const openEdit = (c: CommissionRow) => {
    setEditingId(c.id);
    setForm({
      property: c.property,
      client: c.client,
      type: c.type,
      amount: String(c.amount),
      status: c.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(form.amount);
    if (!form.property.trim() || !form.client.trim() || !Number.isFinite(num) || num <= 0) return;
    setSaving(true);
    try {
      const res = await fetch("/api/commissions", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          property: form.property.trim(),
          client: form.client.trim(),
          type: form.type.trim(),
          amount: num,
          status: form.status,
        }),
      });
      if (res.ok) {
        setModalOpen(false);
        setEditingId(null);
        await loadCommissions();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/commissions?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) await loadCommissions();
  };

  const exportCsv = () => {
    const csv = [
      ["ID", "Property", "Client", "Type", "Date", "Status", "Amount (INR)"],
      ...filtered.map((c) => [
        c.id,
        c.property,
        c.client,
        c.type,
        new Date(c.dealDate).toLocaleDateString("en-IN"),
        c.status,
        String(c.amount),
      ]),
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
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1e0b4b] via-[#311b92] to-[#1d4ed8] p-6 sm:p-7 text-white shadow-xl border border-white/10">
        <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-fuchsia-500/30 blur-3xl" />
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
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white cursor-pointer"
            >
              <Download className="w-4 h-4" /> Export
            </button>
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs sm:text-sm font-bold shadow-lg cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#6730e3]" /> Add Commission
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Earned (Paid)</p>
            <p className="text-2xl font-extrabold text-emerald-600 mt-1">₹{stats.paid.toLocaleString("en-IN")}</p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </span>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Pending / Processing</p>
            <p className="text-2xl font-extrabold text-amber-600 mt-1">₹{stats.pending.toLocaleString("en-IN")}</p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </span>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Pipeline</p>
            <p className="text-2xl font-extrabold text-[#6730e3] mt-1">₹{stats.total.toLocaleString("en-IN")}</p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-indigo-50 text-[#6730e3] flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </span>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search property, client, or commission type..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-200/80 text-sm focus:outline-none focus:border-indigo-400 focus:bg-white"
          />
        </div>
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl shrink-0">
          {(["All", "Paid", "Processing", "Pending"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                statusFilter === s ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-200/70">
            <tr>
              <th className="px-5 py-3.5">Property / Deal</th>
              <th className="px-4 py-3.5">Client</th>
              <th className="px-4 py-3.5">Type</th>
              <th className="px-4 py-3.5">Date</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-right">Amount</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-6 py-10 text-center text-xs text-slate-400">
                  Loading commissions...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-slate-400 text-sm">
                  No commissions recorded yet. Click &ldquo;Add Commission&rdquo; to log a deal.
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-5 py-4 font-bold text-slate-900">{c.property}</td>
                  <td className="px-4 py-4 text-slate-700 font-semibold">{c.client}</td>
                  <td className="px-4 py-4 text-slate-500 text-xs">{c.type}</td>
                  <td className="px-4 py-4 text-slate-500 text-xs">
                    {new Date(c.dealDate).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[10.5px] font-bold border ${
                        c.status === "Paid"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : c.status === "Processing"
                          ? "bg-blue-50 text-blue-700 border-blue-200"
                          : "bg-amber-50 text-amber-700 border-amber-200"
                      }`}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-right font-extrabold text-slate-900">
                    ₹{c.amount.toLocaleString("en-IN")}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      {c.status !== "Paid" && (
                        <button
                          type="button"
                          onClick={() => void markPaid(c.id)}
                          className="h-7 px-2.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3 h-3" /> Paid
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                        title="Edit"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(c.id)}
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingId ? "Edit Commission" : "Add Commission Deal"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Property / Deal *</label>
                <input
                  required
                  value={form.property}
                  onChange={(e) => setForm((p) => ({ ...p, property: e.target.value }))}
                  placeholder="e.g. Flat A-302, Skyline Towers"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Client Name *</label>
                <input
                  required
                  value={form.client}
                  onChange={(e) => setForm((p) => ({ ...p, client: e.target.value }))}
                  placeholder="e.g. Rahul Mehta"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Type</label>
                  <input
                    required
                    value={form.type}
                    onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Amount (₹) *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Status</label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, status: e.target.value as "Paid" | "Processing" | "Pending" }))
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="Pending">Pending</option>
                  <option value="Processing">Processing</option>
                  <option value="Paid">Paid</option>
                </select>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-xs font-bold text-white shadow-md cursor-pointer"
                >
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Save Commission"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
