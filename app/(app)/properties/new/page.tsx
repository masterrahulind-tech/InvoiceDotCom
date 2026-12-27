"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Save,
  MapPin,
  Tag,
  IndianRupee,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Key,
  Landmark,
} from "lucide-react";
import Link from "next/link";

const PROPERTY_TYPES = [
  "Flat/Apartment",
  "Independent House/Villa",
  "Commercial Shop",
  "Office Space",
  "Plot/Land",
];

export default function NewPropertyPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    propertyId: "",
    location: "",
    type: "Rent",
    propertyType: "Flat/Apartment",
    price: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.title,
          sku: formData.propertyId || `PROP-${Date.now().toString().slice(-6)}`,
          category: "Real Estate",
          unit: formData.type,
          hsnCode: formData.location,
          mrp: parseFloat(formData.price) || 0,
          salePrice: parseFloat(formData.price) || 0,
          purchasePrice: 0,
          stockQty: 1,
          taxRate: 0,
        }),
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error || "Failed to create property");
      }

      router.push("/properties");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error adding property");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/properties"
          className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:text-[#6730e3] hover:border-indigo-200 transition-all shadow-xs"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Add New Property
          </h1>
          <p className="text-sm text-slate-500">
            List a residential or commercial unit for rent or sale in your portfolio.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2.5 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-8"
      >
        {/* Listing Mode Toggle */}
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
            Listing Purpose *
          </label>
          <div className="grid grid-cols-2 gap-3">
            {[
              { id: "Rent", label: "For Rent", desc: "Monthly lease & rent receipts", icon: Key },
              { id: "Sell", label: "For Sale", desc: "Outright sale & GST billing", icon: Landmark },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = formData.type === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFormData({ ...formData, type: opt.id })}
                  className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 ${
                    active
                      ? "bg-indigo-50/70 border-indigo-500 ring-2 ring-indigo-500/15"
                      : "bg-slate-50/60 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      active ? "bg-indigo-600 text-white" : "bg-white text-slate-500 border border-slate-200"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-extrabold text-slate-900">{opt.label}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 1: Basic Info */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
            <Building2 className="w-4 h-4 text-[#6730e3]" />
            <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
              Basic Information
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Property Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Luxury 3BHK in Azure Heights"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full h-11 px-4 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Property Code / ID
              </label>
              <input
                type="text"
                placeholder="Auto-generated if blank"
                value={formData.propertyId}
                onChange={(e) => setFormData({ ...formData, propertyId: e.target.value })}
                className="w-full h-11 px-4 bg-slate-50/70 border border-slate-200 rounded-xl text-sm font-mono text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Location</label>
              <div className="relative">
                <MapPin className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="e.g. Andheri West, Mumbai"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full h-11 pl-10 pr-4 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 transition-all"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Property Type & Price */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
            <Tag className="w-4 h-4 text-[#6730e3]" />
            <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
              Category & Pricing
            </h2>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">Property Type</label>
            <div className="flex flex-wrap gap-2">
              {PROPERTY_TYPES.map((pt) => {
                const active = formData.propertyType === pt;
                return (
                  <button
                    key={pt}
                    type="button"
                    onClick={() => setFormData({ ...formData, propertyType: pt })}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      active
                        ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:border-indigo-300"
                    }`}
                  >
                    {pt.replace("/", " / ")}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {formData.type === "Rent" ? "Expected Monthly Rent (₹) *" : "Expected Sale Price (₹) *"}
            </label>
            <div className="relative">
              <IndianRupee className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="number"
                required
                min="0"
                step="0.01"
                placeholder="0.00"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                className="w-full h-12 pl-10 pr-4 bg-slate-50/70 border border-slate-200 rounded-xl text-base font-bold font-mono text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 transition-all"
              />
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex flex-col-reverse sm:flex-row justify-end gap-3">
          <Link
            href="/properties"
            className="inline-flex items-center justify-center px-5 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#6730e3] to-[#2563eb] hover:opacity-95 disabled:opacity-70 text-white px-7 py-3 rounded-xl text-sm font-bold shadow-lg shadow-indigo-500/25 transition-all active:scale-[0.98] cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {loading ? "Saving Property..." : "Save Property"}
          </button>
        </div>
      </form>
    </div>
  );
}
