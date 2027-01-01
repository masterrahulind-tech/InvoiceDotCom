"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Plus,
  MapPin,
  Search,
  ArrowUpRight,
  Loader2,
  Home,
  Key,
  Tag,
  CheckCircle2,
  RotateCcw,
  Receipt,
} from "lucide-react";

interface PropertyItem {
  id: string;
  name: string;
  sku?: string | null;
  unit?: string | null;
  hsnCode?: string | null;
  mrp: number;
  salePrice: number;
  stockQty: number;
}

export default function PropertiesPage() {
  const [search, setSearch] = useState("");
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"All" | "Available" | "Rented" | "Sold">("All");
  const [typeFilter, setTypeFilter] = useState<"All" | "Rent" | "Sell">("All");

  useEffect(() => {
    async function fetchProperties() {
      try {
        const res = await fetch("/api/items?category=Real Estate");
        if (res.ok) {
          const data = await res.json();
          setProperties(data.items || []);
        }
      } catch (err) {
        console.error("Failed to fetch properties:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchProperties();
  }, []);

  const stats = useMemo(() => {
    const total = properties.length;
    const available = properties.filter((p) => p.stockQty > 0).length;
    const rented = properties.filter((p) => p.stockQty <= 0 && p.unit === "Rent").length;
    const sold = properties.filter((p) => p.stockQty <= 0 && p.unit !== "Rent").length;
    return { total, available, rented, sold };
  }, [properties]);

  const filteredProperties = useMemo(() => {
    const q = search.trim().toLowerCase();
    return properties.filter((prop) => {
      const matchesSearch =
        !q ||
        prop.name.toLowerCase().includes(q) ||
        (prop.sku && prop.sku.toLowerCase().includes(q)) ||
        (prop.hsnCode && prop.hsnCode.toLowerCase().includes(q));

      const status =
        prop.stockQty > 0 ? "Available" : prop.unit === "Rent" ? "Rented" : "Sold";
      const matchesStatus = statusFilter === "All" || status === statusFilter;
      const matchesType =
        typeFilter === "All" ||
        (typeFilter === "Rent" ? prop.unit === "Rent" : prop.unit !== "Rent");

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [properties, search, statusFilter, typeFilter]);

  const hasFilters = search !== "" || statusFilter !== "All" || typeFilter !== "All";

  return (
    <div className="space-y-6">
      {/* Executive Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1e0b4b] via-[#311b92] to-[#1d4ed8] p-6 sm:p-7 text-white shadow-xl shadow-indigo-950/20 border border-white/10">
        <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-fuchsia-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 w-64 h-64 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-indigo-200 mb-2.5">
              <Building2 className="w-3 h-3 text-cyan-300" /> Portfolio Catalog
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2.5">
              Properties Catalog
            </h1>
            <p className="text-sm text-slate-300/90 mt-1 max-w-xl">
              Manage active listings, rental units, sold inventory, and generate instant invoices.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/invoices/new?type=RENT_RECEIPT&transaction=RENT"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs sm:text-sm font-semibold backdrop-blur-sm transition-all"
            >
              <Receipt className="w-4 h-4" /> Rent Receipt
            </Link>
            <Link
              href="/properties/new"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs sm:text-sm font-bold shadow-lg transition-all active:scale-[0.98]"
            >
              <Plus className="w-4 h-4 text-[#6730e3]" /> Add Property
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive KPI Filter Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { id: "All" as const, label: "Total Listings", value: stats.total, icon: Building2, cls: "bg-indigo-50 text-indigo-600", ring: "ring-2 ring-indigo-500 border-indigo-300" },
          { id: "Available" as const, label: "Available", value: stats.available, icon: CheckCircle2, cls: "bg-emerald-50 text-emerald-600", ring: "ring-2 ring-emerald-500 border-emerald-300" },
          { id: "Rented" as const, label: "Rented Out", value: stats.rented, icon: Key, cls: "bg-sky-50 text-sky-600", ring: "ring-2 ring-sky-500 border-sky-300" },
          { id: "Sold" as const, label: "Sold Units", value: stats.sold, icon: Tag, cls: "bg-violet-50 text-violet-600", ring: "ring-2 ring-violet-500 border-violet-300" },
        ].map((card) => {
          const Icon = card.icon;
          const active = statusFilter === card.id;
          return (
            <button
              key={card.id}
              onClick={() => setStatusFilter(card.id)}
              className={`text-left bg-white rounded-2xl p-4 border shadow-xs hover:shadow-md transition-all cursor-pointer flex items-center justify-between gap-3 ${
                active ? card.ring : "border-slate-200/80 hover:border-slate-300"
              }`}
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{card.label}</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{card.value}</p>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.cls}`}>
                <Icon className="w-5 h-5" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col lg:flex-row gap-3 justify-between items-stretch lg:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by code, title, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 pl-10 pr-4 bg-slate-50/80 focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/70">
            {(["All", "Rent", "Sell"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  typeFilter === t ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {t === "All" ? "All Types" : `For ${t === "Sell" ? "Sale" : "Rent"}`}
              </button>
            ))}
          </div>
          {hasFilters && (
            <button
              onClick={() => {
                setSearch("");
                setStatusFilter("All");
                setTypeFilter("All");
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          )}
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center p-20 bg-white rounded-2xl border border-slate-200/80 text-slate-400 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
          <span className="text-xs font-semibold">Loading property catalog...</span>
        </div>
      ) : filteredProperties.length === 0 ? (
        <div className="text-center p-16 bg-white rounded-3xl border border-dashed border-slate-300 shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4">
            <Home className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-extrabold text-slate-900 mb-1">No Properties Found</h3>
          <p className="text-sm text-slate-500 mb-6 max-w-sm mx-auto">
            {hasFilters
              ? "No properties match your active search or filters."
              : "List your first property for rent or sale to start tracking deals."}
          </p>
          <Link
            href="/properties/new"
            className="inline-flex items-center gap-2 text-white font-bold bg-gradient-to-r from-[#6730e3] to-[#2563eb] px-5 py-2.5 rounded-xl text-sm shadow-md shadow-indigo-500/25 hover:opacity-95"
          >
            <Plus className="w-4 h-4" /> Add Your First Property
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProperties.map((prop) => {
            const isAvailable = prop.stockQty > 0;
            const isRent = prop.unit === "Rent";
            const status = isAvailable ? "Available" : isRent ? "Rented" : "Sold";
            const price = prop.salePrice > 0 ? prop.salePrice : prop.mrp;

            return (
              <div
                key={prop.id}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-xl hover:-translate-y-0.5 hover:border-indigo-200 transition-all overflow-hidden group flex flex-col"
              >
                <div className="h-36 bg-gradient-to-br from-slate-900 via-indigo-950 to-violet-950 relative overflow-hidden">
                  <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-indigo-500/30 blur-2xl" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Building2 className="w-10 h-10 text-white/25 group-hover:scale-110 transition-transform" />
                  </div>
                  <div className="absolute top-3 left-3">
                    <span className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold bg-black/40 text-white/90 backdrop-blur-sm border border-white/15">
                      {prop.sku || "PROPERTY"}
                    </span>
                  </div>
                  <div className="absolute top-3 right-3 flex gap-1.5">
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm border ${
                        isRent
                          ? "bg-sky-500/20 text-sky-200 border-sky-400/30"
                          : "bg-violet-500/20 text-violet-200 border-violet-400/30"
                      }`}
                    >
                      For {isRent ? "Rent" : "Sale"}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm border ${
                        isAvailable
                          ? "bg-emerald-500/25 text-emerald-200 border-emerald-400/30"
                          : status === "Sold"
                          ? "bg-white/20 text-white border-white/25"
                          : "bg-amber-500/25 text-amber-200 border-amber-400/30"
                      }`}
                    >
                      {status}
                    </span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <h3
                    className="text-base font-extrabold text-slate-900 leading-tight truncate group-hover:text-[#6730e3] transition-colors"
                    title={prop.name}
                  >
                    {prop.name}
                  </h3>
                  <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1.5 truncate">
                    <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                    {prop.hsnCode || "Location not specified"}
                  </p>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex justify-between items-center gap-3">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {isRent ? "Monthly Rent" : "Sale Price"}
                      </div>
                      <div className="text-lg font-black text-slate-900 tabular-nums">
                        ₹{price.toLocaleString("en-IN")}
                        {isRent && <span className="text-xs font-semibold text-slate-400"> /mo</span>}
                      </div>
                    </div>
                    <Link
                      href={`/invoices/new?type=${isRent ? "RENT_RECEIPT&transaction=RENT" : "TAX_INVOICE&transaction=SELL"}`}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-900 hover:bg-[#6730e3] text-white text-xs font-bold transition-colors"
                    >
                      Bill <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
