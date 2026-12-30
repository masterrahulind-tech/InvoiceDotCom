"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Plus,
  Search,
  ArrowDownLeft,
  ArrowUpRight,
  Send,
  Phone,
  MapPin,
  X,
  ChevronRight,
  Scale,
} from "lucide-react";

interface PartyItem {
  id: string;
  name: string;
  partyType: string;
  phone?: string | null;
  address?: string | null;
  gstin?: string | null;
  balanceStatus?: string;
  calculatedBalance?: number;
}

export function PartiesView() {
  const [parties, setParties] = useState<PartyItem[]>([]);
  const [summary, setSummary] = useState({
    totalPartiesCount: 0,
    totalReceivable: 0,
    totalPayable: 0,
    netBalance: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [partyTypeFilter, setPartyTypeFilter] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [newParty, setNewParty] = useState({
    name: "",
    partyType: "customer",
    phone: "",
    email: "",
    address: "",
    gstin: "",
    stateCode: "27",
    openingBalance: "0",
    balanceType: "receivable",
    creditLimit: "",
  });

  const loadParties = useCallback(async () => {
    try {
      setLoading(true);
      const url = `/api/parties?search=${encodeURIComponent(search)}${
        partyTypeFilter ? `&type=${partyTypeFilter}` : ""
      }`;
      const res = await fetch(url);
      const data = await res.json();
      setParties(data.parties || []);
      setSummary(
        data.summary || {
          totalPartiesCount: 0,
          totalReceivable: 0,
          totalPayable: 0,
          netBalance: 0,
        }
      );
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [search, partyTypeFilter]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const url = `/api/parties?search=${encodeURIComponent(search)}${
          partyTypeFilter ? `&type=${partyTypeFilter}` : ""
        }`;
        const res = await fetch(url);
        const data = await res.json();
        if (!active) return;
        setParties(data.parties || []);
        setSummary(
          data.summary || {
            totalPartiesCount: 0,
            totalReceivable: 0,
            totalPayable: 0,
            netBalance: 0,
          }
        );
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
  }, [search, partyTypeFilter]);

  const handleCreateParty = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/parties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newParty),
      });
      if (res.ok) {
        setShowAddModal(false);
        setNewParty({
          name: "",
          partyType: "customer",
          phone: "",
          email: "",
          address: "",
          gstin: "",
          stateCode: "27",
          openingBalance: "0",
          balanceType: "receivable",
          creditLimit: "",
        });
        loadParties();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      {/* Executive Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f1117] via-[#171b2d] to-[#1e1b4b] p-6 sm:p-7 text-white shadow-xl border border-white/10">
        <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-emerald-200 mb-2.5">
              <Users className="w-3 h-3 text-emerald-300" />
              <span className="px-1.5 py-0.5 rounded bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white font-extrabold leading-none">
                IDC
              </span>
              Ledger CRM
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Leads, Customers &amp; Parties
            </h1>
            <p className="text-sm text-slate-300/90 mt-1">
              Track customer receivables, supplier payables, passbook entries, and send WhatsApp reminders.
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs sm:text-sm font-bold shadow-lg transition-all active:scale-[0.98] cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4 text-emerald-600" /> Add New Party
          </button>
        </div>
      </section>

      {/* IDC Ledger Summary Cards (Fixed Light Contrast) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-emerald-50 via-white to-white border border-emerald-200/80 p-5 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-emerald-700 uppercase tracking-wider flex items-center gap-1.5">
              <ArrowDownLeft className="w-4 h-4" /> You Will Get (Receivable)
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <div className="text-3xl font-black text-emerald-700 mt-2 tabular-nums">
            ₹{(summary.totalReceivable || 0).toLocaleString("en-IN")}
          </div>
          <p className="text-xs text-emerald-700/70 mt-1 font-medium">
            Total pending amount from customers
          </p>
        </div>

        <div className="bg-gradient-to-br from-rose-50 via-white to-white border border-rose-200/80 p-5 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-rose-700 uppercase tracking-wider flex items-center gap-1.5">
              <ArrowUpRight className="w-4 h-4" /> You Will Give (Payable)
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
          </div>
          <div className="text-3xl font-black text-rose-700 mt-2 tabular-nums">
            ₹{(summary.totalPayable || 0).toLocaleString("en-IN")}
          </div>
          <p className="text-xs text-rose-700/70 mt-1 font-medium">
            Total payable amount to suppliers
          </p>
        </div>

        <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-sm flex flex-col justify-between">
          <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
            <Scale className="w-4 h-4 text-indigo-600" /> Net Ledger Position
          </span>
          <div className="mt-2">
            <div
              className={`text-3xl font-black tabular-nums ${
                summary.netBalance >= 0 ? "text-emerald-600" : "text-rose-600"
              }`}
            >
              ₹{Math.abs(summary.netBalance || 0).toLocaleString("en-IN")}
            </div>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              {summary.netBalance >= 0 ? "Overall net positive credit" : "Overall net payable balance"}
            </p>
          </div>
        </div>
      </div>

      {/* Search & Party Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white border border-slate-200/80 p-4 rounded-2xl shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search party by name, phone, GSTIN..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 bg-slate-50/80 focus:bg-white border border-slate-200 rounded-xl pl-10 pr-3 text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
          />
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/70 self-start sm:self-auto">
          {[
            { label: `All (${summary.totalPartiesCount || 0})`, value: "" },
            { label: "Customers", value: "customer" },
            { label: "Suppliers", value: "supplier" },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => setPartyTypeFilter(tab.value)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                partyTypeFilter === tab.value
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Parties Grid */}
      {loading ? (
        <div className="p-16 text-center text-sm text-slate-400 bg-white rounded-2xl border border-slate-200/80">
          Loading party directory...
        </div>
      ) : parties.length === 0 ? (
        <div className="p-16 text-center bg-white border border-dashed border-slate-300 rounded-2xl">
          <Users className="w-10 h-10 mx-auto text-slate-300 mb-3" />
          <p className="text-sm font-bold text-slate-800">No party records found</p>
          <p className="text-xs text-slate-500 mt-1 mb-5">Add a customer or supplier to track their ledger.</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add New Party
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {parties.map((party) => {
            const isReceivable = party.balanceStatus === "receivable";
            const balAmount = party.calculatedBalance || 0;
            return (
              <div
                key={party.id}
                className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm hover:shadow-lg hover:-translate-y-0.5 hover:border-indigo-200 transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-slate-900 group-hover:text-[#6730e3] transition-colors truncate">
                        {party.name}
                      </h3>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 capitalize">
                        {party.partyType}
                      </span>
                    </div>

                    {party.gstin ? (
                      <span className="text-[10px] font-mono font-bold bg-violet-50 text-[#6730e3] px-2 py-0.5 rounded-md border border-violet-200/70 shrink-0">
                        {party.gstin}
                      </span>
                    ) : (
                      <span className="text-[10px] font-medium text-slate-400 shrink-0">B2C</span>
                    )}
                  </div>

                  <div className="mt-3.5 space-y-1.5 text-xs text-slate-500">
                    {party.phone && (
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{party.phone}</span>
                      </div>
                    )}
                    {party.address && (
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 truncate">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{party.address}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                      {isReceivable ? "You Will Get" : "You Will Give"}
                    </span>
                    <div
                      className={`text-lg font-black tabular-nums ${
                        isReceivable ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      ₹{balAmount.toLocaleString("en-IN")}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {party.phone && balAmount > 0 && isReceivable && (
                      <a
                        href={`https://wa.me/${party.phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                          `Hello ${party.name}, your outstanding balance is ₹${balAmount.toLocaleString(
                            "en-IN"
                          )}. Kindly make the payment via UPI. Thank you!`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 flex items-center gap-1 transition-colors"
                      >
                        <Send className="w-3 h-3" /> Remind
                      </a>
                    )}
                    <Link
                      href={`/parties/${party.id}`}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-900 hover:bg-[#6730e3] text-white flex items-center gap-1 transition-colors"
                    >
                      Ledger <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Party Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-600" /> Add New Party / Customer
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-200/60 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateParty} className="p-6 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Party Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sharma Enterprises"
                    value={newParty.name}
                    onChange={(e) => setNewParty({ ...newParty, name: e.target.value })}
                    className="w-full h-10 bg-slate-50/70 border border-slate-200 rounded-xl px-3.5 text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Party Type</label>
                  <select
                    value={newParty.partyType}
                    onChange={(e) => setNewParty({ ...newParty, partyType: e.target.value })}
                    className="w-full h-10 bg-slate-50/70 border border-slate-200 rounded-xl px-3 text-sm text-slate-900 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="customer">Customer</option>
                    <option value="supplier">Supplier</option>
                    <option value="both">Both</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+91 98765 43210"
                    value={newParty.phone}
                    onChange={(e) => setNewParty({ ...newParty, phone: e.target.value })}
                    className="w-full h-10 bg-slate-50/70 border border-slate-200 rounded-xl px-3.5 text-sm text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">GSTIN (Optional)</label>
                  <input
                    type="text"
                    placeholder="27AAAAA0000A1Z5"
                    value={newParty.gstin}
                    onChange={(e) => setNewParty({ ...newParty, gstin: e.target.value })}
                    className="w-full h-10 bg-slate-50/70 border border-slate-200 rounded-xl px-3.5 text-sm font-mono uppercase text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 mb-1.5 font-bold">Billing Address</label>
                <input
                  type="text"
                  placeholder="Street, City, Pincode"
                  value={newParty.address}
                  onChange={(e) => setNewParty({ ...newParty, address: e.target.value })}
                  className="w-full h-10 bg-slate-50/70 border border-slate-200 rounded-xl px-3.5 text-sm text-slate-900 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Opening Balance (₹)</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={newParty.openingBalance}
                    onChange={(e) => setNewParty({ ...newParty, openingBalance: e.target.value })}
                    className="w-full h-10 bg-slate-50/70 border border-slate-200 rounded-xl px-3.5 text-sm font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Balance Direction</label>
                  <select
                    value={newParty.balanceType}
                    onChange={(e) => setNewParty({ ...newParty, balanceType: e.target.value })}
                    className="w-full h-10 bg-slate-50/70 border border-slate-200 rounded-xl px-3 text-sm text-slate-900 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="receivable">You Will Get (Receivable)</option>
                    <option value="payable">You Will Give (Payable)</option>
                  </select>
                </div>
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
                  Save Party
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
