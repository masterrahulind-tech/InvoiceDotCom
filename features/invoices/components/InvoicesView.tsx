"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Receipt,
  Plus,
  Search,
  Download,
  IndianRupee,
  CheckCircle2,
  Clock,
  AlertCircle,
  Printer,
  FileText,
} from "lucide-react";
import { StatusBadge } from "@/features/dashboard/components/DashboardUI";

interface InvoiceRow {
  id: string;
  invoiceNo: string;
  createdAt: string;
  billingType?: string;
  taxableAmount: number;
  totalAmount: number;
  paidAmount?: number;
  status: string;
  client?: { name?: string; gstin?: string };
}

export function InvoicesView() {
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function loadInvoices() {
      try {
        setLoading(true);
        const url = `/api/invoices${statusFilter ? `?status=${statusFilter}` : ""}`;
        const res = await fetch(url);
        const data = await res.json();
        setInvoices(data.invoices || []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    loadInvoices();
  }, [statusFilter]);

  const filteredInvoices = useMemo(() => {
    if (!search.trim()) return invoices;
    const s = search.trim().toLowerCase();
    return invoices.filter(
      (inv) =>
        inv.invoiceNo.toLowerCase().includes(s) ||
        inv.client?.name?.toLowerCase().includes(s) ||
        inv.client?.gstin?.toLowerCase().includes(s)
    );
  }, [invoices, search]);

  const stats = useMemo(() => {
    const totalVal = filteredInvoices.reduce((s, i) => s + (i.totalAmount || 0), 0);
    const paidCount = filteredInvoices.filter((i) => i.status === "paid").length;
    const partialCount = filteredInvoices.filter((i) => i.status === "partially_paid").length;
    const pendingCount = filteredInvoices.filter(
      (i) => i.status === "pending" || i.status === "unpaid"
    ).length;
    return { totalVal, paidCount, partialCount, pendingCount };
  }, [filteredInvoices]);

  const exportCsv = () => {
    const csv = [
      ["Invoice No", "Date", "Customer", "GSTIN", "Type", "Taxable (INR)", "Total (INR)", "Status"],
      ...filteredInvoices.map((inv) => [
        inv.invoiceNo,
        new Date(inv.createdAt).toLocaleDateString("en-IN"),
        inv.client?.name || "Client",
        inv.client?.gstin || "",
        inv.billingType || "B2B",
        String(inv.taxableAmount),
        String(inv.totalAmount),
        inv.status,
      ]),
    ]
      .map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "invoices-export.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Executive Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f1117] via-[#171b2d] to-[#1e1b4b] p-6 sm:p-7 text-white shadow-xl border border-white/10">
        <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-indigo-200 mb-2.5">
              <Receipt className="w-3 h-3 text-cyan-300" /> GST Billing Suite
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              GST Billing &amp; Sales Invoices
            </h1>
            <p className="text-sm text-slate-300/90 mt-1">
              Manage tax invoices, track payment settlements, and export GST-ready records.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4" /> Export CSV
            </button>
            <Link
              href="/invoices/new?clear=true"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs sm:text-sm font-bold shadow-lg transition-all active:scale-[0.98]"
            >
              <Plus className="w-4 h-4 text-[#6730e3]" /> Create GST Invoice
            </Link>
          </div>
        </div>
      </section>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Billed</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
              ₹{Math.round(stats.totalVal).toLocaleString("en-IN")}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Paid</p>
            <p className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">{stats.paidCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Partially Paid</p>
            <p className="text-2xl font-extrabold text-amber-600 mt-1 tabular-nums">{stats.partialCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Pending</p>
            <p className="text-2xl font-extrabold text-rose-600 mt-1 tabular-nums">{stats.pendingCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white border border-slate-200/80 p-4 rounded-2xl shadow-sm">
        <div className="relative w-full lg:max-w-sm">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search Invoice No, Customer, GSTIN..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 bg-slate-50/80 focus:bg-white border border-slate-200 rounded-xl pl-10 pr-4 text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
          />
        </div>

        <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200/70 self-start lg:self-auto">
          {[
            { label: "All Invoices", value: "" },
            { label: "Paid", value: "paid" },
            { label: "Partial", value: "partially_paid" },
            { label: "Pending", value: "pending" },
          ].map((btn) => (
            <button
              key={btn.value}
              onClick={() => setStatusFilter(btn.value)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                statusFilter === btn.value
                  ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/70"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Invoices Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-16 text-center text-sm text-slate-400">Loading invoices...</div>
        ) : filteredInvoices.length === 0 ? (
          <div className="p-16 text-center">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto mb-3">
              <FileText className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-800">No invoices found</p>
            <p className="text-xs text-slate-500 mt-1 mb-5">
              Create your first GST invoice to start tracking sales and payments.
            </p>
            <Link
              href="/invoices/new?clear=true"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white text-xs font-bold shadow-md"
            >
              <Plus className="w-4 h-4" /> New Invoice
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="text-[11px] font-bold text-slate-400 bg-slate-50/90 border-b border-slate-200/70 uppercase tracking-wider">
                  <th className="py-3.5 px-5 whitespace-nowrap">Invoice No</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Date</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Customer Party</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Type</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Taxable</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Total Amount</th>
                  <th className="py-3.5 px-4 text-center whitespace-nowrap">Status</th>
                  <th className="py-3.5 px-5 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[#6730e3]">
                        <Receipt className="w-3.5 h-3.5" /> {inv.invoiceNo}
                      </span>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap text-xs text-slate-500 font-medium">
                      {new Date(inv.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="font-bold text-slate-900">{inv.client?.name || "Client"}</div>
                      {inv.client?.gstin && (
                        <div className="text-[10px] font-mono text-emerald-700 mt-0.5">
                          GSTIN: {inv.client.gstin}
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/70">
                        {inv.billingType || "B2B"}
                      </span>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap text-right text-slate-600 tabular-nums text-xs font-semibold">
                      ₹{inv.taxableAmount.toLocaleString("en-IN")}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap text-right font-extrabold text-slate-900 tabular-nums">
                      ₹{inv.totalAmount.toLocaleString("en-IN")}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap text-center">
                      <StatusBadge status={inv.status} />
                    </td>
                    <td className="py-4 px-5 whitespace-nowrap text-right">
                      <Link
                        href={`/invoices/${inv.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-900 hover:bg-[#6730e3] text-white transition-colors"
                      >
                        <Printer className="w-3.5 h-3.5" /> View &amp; Print
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
