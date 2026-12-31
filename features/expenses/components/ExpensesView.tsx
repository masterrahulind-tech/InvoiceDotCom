"use client";

import { useEffect, useState } from "react";
import {
  Wallet,
  Plus,
  Receipt,
  X,
  Percent,
  CheckCircle2,
  Download,
} from "lucide-react";

interface ExpenseRow {
  id: string;
  date: string;
  category: string;
  vendorName?: string | null;
  gstin?: string | null;
  paymentMode: string;
  taxAmount: number;
  amount: number;
}

export function ExpensesView() {
  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const [summary, setSummary] = useState({
    totalExpensesCount: 0,
    totalExpense: 0,
    totalInputGst: 0,
  });
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [vertical, setVertical] = useState("other");
  const isRestaurant = vertical === "restaurant";

  const [newExpense, setNewExpense] = useState({
    category: "Rent",
    amount: "",
    taxAmount: "",
    vendorName: "",
    gstin: "",
    paymentMode: "bank",
    notes: "",
  });

  const loadExpenses = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/expenses");
      const data = await res.json();
      setExpenses(data.expenses || []);
      setSummary(
        data.summary || { totalExpensesCount: 0, totalExpense: 0, totalInputGst: 0 }
      );
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [expRes, dashRes] = await Promise.all([
          fetch("/api/expenses"),
          fetch("/api/dashboard"),
        ]);
        const data = await expRes.json();
        if (!active) return;
        setExpenses(data.expenses || []);
        setSummary(
          data.summary || { totalExpensesCount: 0, totalExpense: 0, totalInputGst: 0 }
        );
        if (dashRes.ok) {
          const d = await dashRes.json();
          const v = d?.profile?.vertical || "other";
          setVertical(v);
          if (v === "restaurant") {
            setNewExpense((prev) => ({ ...prev, category: "Groceries & Veg", paymentMode: "upi" }));
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newExpense),
      });
      if (res.ok) {
        setShowAddModal(false);
        setNewExpense({
          category: "Rent",
          amount: "",
          taxAmount: "",
          vendorName: "",
          gstin: "",
          paymentMode: "bank",
          notes: "",
        });
        loadExpenses();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const exportCsv = () => {
    const csv = [
      ["Date", "Category", "Vendor", "GSTIN", "Payment Mode", "Input GST (INR)", "Amount (INR)"],
      ...expenses.map((exp) => [
        new Date(exp.date).toLocaleDateString("en-IN"),
        exp.category,
        exp.vendorName || "General Vendor",
        exp.gstin || "",
        exp.paymentMode,
        String(exp.taxAmount),
        String(exp.amount),
      ]),
    ]
      .map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "expenses-itc-export.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Compact Royal Header (Restaurants) / Executive Banner (Others) */}
      {isRestaurant ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#e6e0d4]">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-2xl bg-[#100f23] text-[#f3d893] flex items-center justify-center shadow-sm">
              <Wallet className="w-5 h-5" />
            </span>
            <div>
              <h1 className="font-heading text-xl font-extrabold text-[#100f23] leading-tight">
                Kitchen &amp; Outlet Expenses
              </h1>
              <p className="text-[11px] font-semibold text-[#7a7468]">
                Log groceries, gas, packaging, staff salary &amp; daily vendor bills
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={exportCsv}
              className="h-9 px-3.5 rounded-xl bg-white border border-[#dfd9cb] hover:border-[#c99b3b] text-[#100f23] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#c99b3b]" /> Export CSV
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#161332] to-[#4f28c9] text-[#f3d893] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Expense
            </button>
          </div>
        </div>
      ) : (
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f1117] via-[#171b2d] to-[#1e1b4b] p-6 sm:p-7 text-white shadow-xl border border-white/10">
          <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-violet-500/25 blur-3xl" />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-violet-200 mb-2.5">
                <Wallet className="w-3 h-3 text-violet-300" /> Expense &amp; ITC Tracking
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Business Expenses &amp; Input GST
              </h1>
              <p className="text-sm text-slate-300/90 mt-1">
                Log overheads, rent, utilities, and claim Input Tax Credit on vendor bills.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={exportCsv}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs sm:text-sm font-semibold cursor-pointer"
              >
                <Download className="w-4 h-4" /> Export CSV
              </button>
              <button
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs sm:text-sm font-bold shadow-lg transition-all active:scale-[0.98] cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#6730e3]" /> Record Expense
              </button>
            </div>
          </div>
        </section>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Total Expenses
          </span>
          <div className="text-3xl font-black text-slate-900 mt-2 tabular-nums">
            ₹{(summary.totalExpense || 0).toLocaleString("en-IN")}
          </div>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            {summary.totalExpensesCount || 0} voucher(s) recorded
          </p>
        </div>

        <div className="bg-gradient-to-br from-violet-50 via-white to-white border border-violet-200/80 p-5 rounded-2xl shadow-sm">
          <span className="text-[11px] font-bold text-violet-700 uppercase tracking-wider flex items-center gap-1">
            <Percent className="w-3.5 h-3.5" /> Input GST Credit (ITC)
          </span>
          <div className="text-3xl font-black text-violet-700 mt-2 tabular-nums">
            ₹{(summary.totalInputGst || 0).toLocaleString("en-IN")}
          </div>
          <p className="text-xs text-violet-600/80 mt-1 font-medium">
            Eligible to offset GSTR-3B liability
          </p>
        </div>

        <div className="bg-gradient-to-br from-emerald-50 via-white to-white border border-emerald-200/80 p-5 rounded-2xl shadow-sm">
          <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Sync Status
          </span>
          <div className="text-3xl font-black text-emerald-700 mt-2">Synced</div>
          <p className="text-xs text-emerald-700/70 mt-1 font-medium">
            Expenses synced with GST reports
          </p>
        </div>
      </div>

      {/* Expenses Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#6730e3]" /> Expense Vouchers List
          </h2>
          <span className="text-xs font-semibold text-slate-500">{expenses.length} entries</span>
        </div>

        {loading ? (
          <div className="p-14 text-center text-sm text-slate-400">Loading expenses...</div>
        ) : expenses.length === 0 ? (
          <div className="p-14 text-center">
            <Wallet className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-bold text-slate-800">No expenses recorded yet</p>
            <p className="text-xs text-slate-500 mt-1 mb-5">Log a vendor voucher to track ITC credits.</p>
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Record New Expense
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse min-w-[660px]">
              <thead>
                <tr className="text-[11px] font-bold text-slate-400 bg-white border-b border-slate-100 uppercase tracking-wider">
                  <th className="py-3.5 px-5 whitespace-nowrap">Date</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Category</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Vendor &amp; GSTIN</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Payment Mode</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Input GST</th>
                  <th className="py-3.5 px-5 text-right whitespace-nowrap">Total Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 px-5 text-xs font-medium text-slate-500 whitespace-nowrap">
                      {new Date(exp.date).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-violet-50 text-violet-700 border border-violet-200/70">
                        {exp.category}
                      </span>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="font-bold text-slate-900">
                        {exp.vendorName || "General Vendor"}
                      </div>
                      {exp.gstin && (
                        <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                          GSTIN: {exp.gstin}
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-4 uppercase text-slate-600 text-xs font-semibold whitespace-nowrap">
                      {exp.paymentMode}
                    </td>
                    <td className="py-4 px-4 text-right font-bold text-violet-700 tabular-nums whitespace-nowrap">
                      ₹{exp.taxAmount.toLocaleString("en-IN")}
                    </td>
                    <td className="py-4 px-5 text-right font-black text-slate-900 tabular-nums whitespace-nowrap">
                      ₹{exp.amount.toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Record Expense Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Wallet className="w-5 h-5 text-[#6730e3]" /> Record Business Expense
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-200/60 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateExpense} className="p-6 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Category *</label>
                  <select
                    value={newExpense.category}
                    onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })}
                    className="w-full h-10 bg-slate-50/70 border border-slate-200 rounded-xl px-3 text-sm text-slate-900 focus:outline-none focus:border-indigo-500"
                  >
                    {isRestaurant ? (
                      <>
                        <option value="Groceries & Veg">Groceries &amp; Vegetables</option>
                        <option value="Dairy & Bakery">Dairy, Milk &amp; Bakery</option>
                        <option value="Meat & Poultry">Meat, Chicken &amp; Seafood</option>
                        <option value="Gas & Cylinder">LPG Gas &amp; Fuel</option>
                        <option value="Packaging">Takeaway Boxes &amp; Packaging</option>
                        <option value="Staff Salary">Staff Salary &amp; Wages</option>
                        <option value="Rent">Outlet Rent</option>
                        <option value="Electricity & Water">Electricity &amp; Water</option>
                        <option value="Kitchen Maintenance">Kitchen Repair &amp; Cleaning</option>
                        <option value="Other">Other</option>
                      </>
                    ) : (
                      <>
                        <option value="Rent">Rent &amp; Real Estate</option>
                        <option value="Utility">Electricity &amp; Utility</option>
                        <option value="Salary">Salary &amp; Staff</option>
                        <option value="Transport">Transport &amp; Logistics</option>
                        <option value="Office">Office Supplies</option>
                        <option value="Maintenance">Repair &amp; Maintenance</option>
                        <option value="Purchase">Vendor Purchase</option>
                        <option value="Other">Other</option>
                      </>
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Total Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    step="0.01"
                    placeholder="25000"
                    value={newExpense.amount}
                    onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                    className="w-full h-10 bg-slate-50/70 border border-slate-200 rounded-xl px-3.5 text-sm font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Vendor Name</label>
                  <input
                    type="text"
                    placeholder={isRestaurant ? "e.g. Fresh Mandi, Gas Agency" : "e.g. Airtel Broadband"}
                    value={newExpense.vendorName}
                    onChange={(e) => setNewExpense({ ...newExpense, vendorName: e.target.value })}
                    className="w-full h-10 bg-slate-50/70 border border-slate-200 rounded-xl px-3.5 text-sm text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Vendor GSTIN (ITC)</label>
                  <input
                    type="text"
                    placeholder="27AAACG0000A1Z2"
                    value={newExpense.gstin}
                    onChange={(e) => setNewExpense({ ...newExpense, gstin: e.target.value })}
                    className="w-full h-10 bg-slate-50/70 border border-slate-200 rounded-xl px-3.5 text-sm font-mono uppercase text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Input GST Amount (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="4500"
                    value={newExpense.taxAmount}
                    onChange={(e) => setNewExpense({ ...newExpense, taxAmount: e.target.value })}
                    className="w-full h-10 bg-slate-50/70 border border-slate-200 rounded-xl px-3.5 text-sm text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Payment Mode</label>
                  <select
                    value={newExpense.paymentMode}
                    onChange={(e) => setNewExpense({ ...newExpense, paymentMode: e.target.value })}
                    className="w-full h-10 bg-slate-50/70 border border-slate-200 rounded-xl px-3 text-sm text-slate-900 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="bank">Bank Transfer / Cheque</option>
                    <option value="upi">UPI / GPay / PhonePe</option>
                    <option value="cash">Cash</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 mb-1.5 font-bold">Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Monthly office rent"
                  value={newExpense.notes}
                  onChange={(e) => setNewExpense({ ...newExpense, notes: e.target.value })}
                  className="w-full h-10 bg-slate-50/70 border border-slate-200 rounded-xl px-3.5 text-sm text-slate-900 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] hover:opacity-95 text-white text-sm font-bold shadow-md cursor-pointer"
                >
                  Save Voucher
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
