"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Gift,
  Nfc,
  Plus,
  QrCode,
  Save,
  Search,
  Star,
  Tag,
  Trash2,
  Users,
} from "lucide-react";

interface CouponRow {
  id: string;
  code: string;
  title: string;
  discountType: "PERCENT" | "FLAT";
  discountValue: number;
  minOrderAmount: number;
  maxDiscountInr: number | null;
  regularOnly: boolean;
  autoApply: boolean;
  usedCount: number;
  active: boolean;
}

interface LoyaltyAccount {
  id: string;
  phone: string;
  name: string | null;
  pointsBalance: number;
  totalSpent: number;
  visitCount: number;
  lastVisitAt: string | null;
}

interface FeedbackRow {
  id: string;
  customerName: string | null;
  customerPhone: string | null;
  rating: number;
  comment: string | null;
  source: string;
  redirectedToGoogle: boolean;
  createdAt: string;
}

interface NfcCardRow {
  id: string;
  label: string;
  token: string;
  targetType: string;
  scansCount: number;
  active: boolean;
  table: { id: string; label: string } | null;
}

export default function RestaurantGrowthPage() {
  const [tab, setTab] = useState<"loyalty" | "reviews">("loyalty");
  const [toast, setToast] = useState<string | null>(null);

  // Loyalty state
  const [accounts, setAccounts] = useState<LoyaltyAccount[]>([]);
  const [loyaltySummary, setLoyaltySummary] = useState({
    membersCount: 0,
    totalPointsOutstanding: 0,
    totalLoyaltySpend: 0,
  });
  const [loyaltySettings, setLoyaltySettings] = useState({
    loyaltyEnabled: true,
    pointsPer100: 5,
    pointValueInr: 1,
    minRedeemPoints: 50,
    maxDiscountPct: 20,
  });
  const [guestSearch, setGuestSearch] = useState("");
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [couponForm, setCouponForm] = useState({
    code: "",
    title: "",
    discountType: "PERCENT" as "PERCENT" | "FLAT",
    discountValue: "10",
    minOrderAmount: "0",
    regularOnly: true,
    autoApply: true,
  });

  // Reviews & NFC state
  const [feedbacks, setFeedbacks] = useState<FeedbackRow[]>([]);
  const [reviewSummary, setReviewSummary] = useState({
    total: 0,
    avgRating: 0,
    googleRedirects: 0,
    lowRatings: 0,
  });
  const [googleReviewUrl, setGoogleReviewUrl] = useState("");
  const [cards, setCards] = useState<NfcCardRow[]>([]);
  const [tables, setTables] = useState<Array<{ id: string; label: string }>>([]);
  const [newLabel, setNewLabel] = useState("");
  const [newTarget, setNewTarget] = useState<"ALL" | "REVIEW" | "MENU" | "LOYALTY">("ALL");
  const [newTableId, setNewTableId] = useState("");

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2800);
  }, []);

  const loadAll = useCallback(async () => {
    const [loyRes, revRes, nfcRes, coupRes] = await Promise.all([
      fetch("/api/restaurant/loyalty", { cache: "no-store" }),
      fetch("/api/restaurant/reviews", { cache: "no-store" }),
      fetch("/api/restaurant/nfc", { cache: "no-store" }),
      fetch("/api/restaurant/coupons", { cache: "no-store" }),
    ]);

    if (loyRes.ok) {
      const d = await loyRes.json();
      setAccounts(d.accounts || []);
      setLoyaltySummary(
        d.summary || { membersCount: 0, totalPointsOutstanding: 0, totalLoyaltySpend: 0 }
      );
      if (d.settings) {
        setLoyaltySettings({
          loyaltyEnabled: d.settings.loyaltyEnabled,
          pointsPer100: d.settings.pointsPer100,
          pointValueInr: d.settings.pointValueInr,
          minRedeemPoints: d.settings.minRedeemPoints,
          maxDiscountPct: d.settings.maxDiscountPct,
        });
      }
    }
    if (revRes.ok) {
      const r = await revRes.json();
      setFeedbacks(r.feedbacks || []);
      setReviewSummary(r.summary || { total: 0, avgRating: 0, googleRedirects: 0, lowRatings: 0 });
      setGoogleReviewUrl(r.googleReviewUrl || "");
    }
    if (nfcRes.ok) {
      const n = await nfcRes.json();
      setCards(n.cards || []);
      setTables(n.tables || []);
    }
    if (coupRes.ok) {
      const c = await coupRes.json();
      setCoupons(c.coupons || []);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadAll();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadAll]);

  const saveLoyaltyRules = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/restaurant/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(loyaltySettings),
    });
    if (res.ok) notify("Loyalty rules saved!");
  };

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponForm.code.trim() || !couponForm.title.trim()) return;
    const res = await fetch("/api/restaurant/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: couponForm.code.trim().toUpperCase(),
        title: couponForm.title.trim(),
        discountType: couponForm.discountType,
        discountValue: Number(couponForm.discountValue),
        minOrderAmount: Number(couponForm.minOrderAmount) || 0,
        regularOnly: couponForm.regularOnly,
        autoApply: couponForm.autoApply,
      }),
    });
    if (res.ok) {
      setCouponForm({
        code: "",
        title: "",
        discountType: "PERCENT",
        discountValue: "10",
        minOrderAmount: "0",
        regularOnly: true,
        autoApply: true,
      });
      await loadAll();
      notify("Coupon / Auto-Reward created!");
    } else {
      const err = await res.json().catch(() => ({}));
      notify(err.error || "Could not create coupon");
    }
  };

  const toggleCouponActive = async (id: string, active: boolean) => {
    await fetch("/api/restaurant/coupons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, active: !active }),
    });
    await loadAll();
  };

  const deleteCoupon = async (id: string) => {
    await fetch(`/api/restaurant/coupons?id=${id}`, { method: "DELETE" });
    await loadAll();
    notify("Coupon deleted");
  };

  const createCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    const res = await fetch("/api/restaurant/nfc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label: newLabel.trim(),
        targetType: newTarget,
        tableId: newTableId || null,
      }),
    });
    if (res.ok) {
      setNewLabel("");
      setNewTableId("");
      await loadAll();
      notify("Smart NFC / QR card created!");
    }
  };

  const deleteCard = async (id: string) => {
    await fetch(`/api/restaurant/nfc?id=${id}`, { method: "DELETE" });
    await loadAll();
  };

  const getTapUrl = (token: string) =>
    typeof window !== "undefined" ? `${window.location.origin}/tap/${token}` : `/tap/${token}`;

  const writeToNfc = async (token: string) => {
    const url = getTapUrl(token);
    if (typeof window === "undefined" || !("NDEFReader" in window)) {
      await navigator.clipboard.writeText(url);
      notify("Link copied! (Web NFC writing works on Android Chrome)");
      return;
    }
    try {
      const NdefCtor = (
        window as unknown as {
          NDEFReader: new () => { write: (msg: { records: unknown[] }) => Promise<void> };
        }
      ).NDEFReader;
      const ndef = new NdefCtor();
      await ndef.write({ records: [{ recordType: "url", data: url }] });
      notify("Written to NFC tag!");
    } catch {
      notify("Tap cancelled or NFC disabled.");
    }
  };

  return (
    <div className="space-y-5 max-w-6xl">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-2xl bg-[#100f23] text-white text-xs font-bold border border-[#c99b3b]/40 shadow-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#d4a84b]" /> {toast}
        </div>
      )}

      {/* Compact Royal Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#e6e0d4]">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setTab("loyalty")}
            className={`px-5 py-3 text-sm font-extrabold border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              tab === "loyalty"
                ? "border-[#4f28c9] text-[#4f28c9]"
                : "border-transparent text-[#7a7468] hover:text-[#100f23]"
            }`}
          >
            <Gift className="w-4 h-4" /> Loyalty
          </button>
          <button
            onClick={() => setTab("reviews")}
            className={`px-5 py-3 text-sm font-extrabold border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              tab === "reviews"
                ? "border-[#4f28c9] text-[#4f28c9]"
                : "border-transparent text-[#7a7468] hover:text-[#100f23]"
            }`}
          >
            <Star className="w-4 h-4" /> Reviews &amp; NFC
          </button>
        </div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#c99b3b] pb-2">
          Customer Growth
        </span>
      </div>

      {tab === "loyalty" ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-white border border-[#e6e0d4] p-5">
              <div className="text-[11px] font-bold uppercase text-[#7a7468]">Members</div>
              <div className="font-heading text-2xl font-extrabold text-[#100f23] mt-1">
                {loyaltySummary.membersCount}
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-[#e6e0d4] p-5">
              <div className="text-[11px] font-bold uppercase text-[#7a7468]">Active Points</div>
              <div className="font-heading text-2xl font-extrabold text-[#4f28c9] mt-1">
                {loyaltySummary.totalPointsOutstanding.toFixed(0)} pts
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-[#e6e0d4] p-5">
              <div className="text-[11px] font-bold uppercase text-[#7a7468]">Repeat Revenue</div>
              <div className="font-heading text-2xl font-extrabold text-emerald-700 mt-1">
                ₹{loyaltySummary.totalLoyaltySpend.toLocaleString("en-IN")}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={saveLoyaltyRules}
              className="lg:col-span-5 rounded-3xl bg-white border border-[#e6e0d4] p-6 space-y-4"
            >
              <h2 className="font-heading text-base font-extrabold text-[#100f23]">
                Automatic Reward Rules
              </h2>
              <label className="flex items-center justify-between p-3 rounded-xl bg-[#fbfaf7] border border-[#e6e0d4] cursor-pointer">
                <span className="text-xs font-bold text-[#100f23]">Enable Auto Loyalty</span>
                <input
                  type="checkbox"
                  checked={loyaltySettings.loyaltyEnabled}
                  onChange={(e) =>
                    setLoyaltySettings((p) => ({ ...p, loyaltyEnabled: e.target.checked }))
                  }
                  className="w-4 h-4 accent-[#4f28c9]"
                />
              </label>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-[#5a5449] mb-1">Points per ₹100</label>
                  <input
                    type="number"
                    step="0.5"
                    value={loyaltySettings.pointsPer100}
                    onChange={(e) =>
                      setLoyaltySettings((p) => ({ ...p, pointsPer100: Number(e.target.value) }))
                    }
                    className="w-full h-9.5 px-3 rounded-xl border border-[#dfd9cb] font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#5a5449] mb-1">1 Point Value (₹)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={loyaltySettings.pointValueInr}
                    onChange={(e) =>
                      setLoyaltySettings((p) => ({ ...p, pointValueInr: Number(e.target.value) }))
                    }
                    className="w-full h-9.5 px-3 rounded-xl border border-[#dfd9cb] font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#5a5449] mb-1">Min Redeem Pts</label>
                  <input
                    type="number"
                    value={loyaltySettings.minRedeemPoints}
                    onChange={(e) =>
                      setLoyaltySettings((p) => ({ ...p, minRedeemPoints: Number(e.target.value) }))
                    }
                    className="w-full h-9.5 px-3 rounded-xl border border-[#dfd9cb] font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#5a5449] mb-1">Max Bill Discount %</label>
                  <input
                    type="number"
                    value={loyaltySettings.maxDiscountPct}
                    onChange={(e) =>
                      setLoyaltySettings((p) => ({ ...p, maxDiscountPct: Number(e.target.value) }))
                    }
                    className="w-full h-9.5 px-3 rounded-xl border border-[#dfd9cb] font-bold"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-gradient-to-r from-[#161332] to-[#4f28c9] text-[#f3d893] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" /> Save Loyalty Rules
              </button>
            </form>

            <div className="lg:col-span-7 rounded-3xl bg-white border border-[#e6e0d4] p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-base font-extrabold text-[#100f23] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#c99b3b]" /> Saved Guests CRM ({accounts.length})
                </h2>
                <div className="relative w-full sm:w-52">
                  <Search className="w-3.5 h-3.5 text-[#7a7468] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search name or phone..."
                    value={guestSearch}
                    onChange={(e) => setGuestSearch(e.target.value)}
                    className="w-full h-8 pl-8 pr-2.5 rounded-xl border border-[#dfd9cb] text-xs focus:border-[#4f28c9] focus:outline-none"
                  />
                </div>
              </div>
              {accounts.length === 0 ? (
                <p className="text-xs text-[#7a7468] py-8 text-center">
                  Enter a guest&apos;s 10-digit phone in POS to save their profile &amp; earn points.
                </p>
              ) : (
                <div className="divide-y divide-[#f3f0e9] max-h-[280px] overflow-y-auto">
                  {accounts
                    .filter((a) =>
                      !guestSearch.trim()
                        ? true
                        : `${a.name || ""} ${a.phone}`
                            .toLowerCase()
                            .includes(guestSearch.trim().toLowerCase())
                    )
                    .map((a) => (
                      <div key={a.id} className="py-3 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-bold text-[#100f23] flex items-center gap-1.5">
                            {a.name || "Guest"}
                            {a.visitCount >= 2 && (
                              <span className="px-1.5 py-0.5 rounded bg-[#faf3e0] text-[#8a6510] text-[9.5px] font-extrabold">
                                Regular
                              </span>
                            )}
                          </div>
                          <div className="text-[#7a7468]">
                            {a.phone} · {a.visitCount} visit{a.visitCount === 1 ? "" : "s"}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-extrabold text-[#4f28c9]">
                            {a.pointsBalance.toFixed(0)} pts
                          </div>
                          <div className="text-[#7a7468]">₹{a.totalSpent.toLocaleString("en-IN")}</div>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>

          {/* Custom Coupons & Automatic Regular-Customer Reward Rules */}
          <section className="rounded-3xl bg-white border border-[#e6e0d4] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-heading text-base font-extrabold text-[#100f23] flex items-center gap-2">
                  <Tag className="w-4 h-4 text-[#c99b3b]" /> Custom Coupons &amp; Auto-Reward Rules
                </h2>
                <p className="text-[11px] text-[#7a7468]">
                  Create promo codes or automatic discounts that apply when regular customers enter their phone in POS.
                </p>
              </div>
            </div>

            <form onSubmit={createCoupon} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
              <input
                required
                placeholder="Code (e.g. VIP10)"
                value={couponForm.code}
                onChange={(e) => setCouponForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                className="h-9.5 px-3 rounded-xl border border-[#dfd9cb] font-mono font-bold uppercase"
              />
              <input
                required
                placeholder="Title (e.g. Regular 10% Off)"
                value={couponForm.title}
                onChange={(e) => setCouponForm((p) => ({ ...p, title: e.target.value }))}
                className="h-9.5 px-3 rounded-xl border border-[#dfd9cb] font-semibold sm:col-span-2 lg:col-span-2"
              />
              <select
                value={couponForm.discountType}
                onChange={(e) =>
                  setCouponForm((p) => ({ ...p, discountType: e.target.value as "PERCENT" | "FLAT" }))
                }
                className="h-9.5 px-2.5 rounded-xl border border-[#dfd9cb] bg-white font-bold"
              >
                <option value="PERCENT">% Off</option>
                <option value="FLAT">Flat ₹ Off</option>
              </select>
              <input
                required
                type="number"
                min="1"
                placeholder="Value"
                value={couponForm.discountValue}
                onChange={(e) => setCouponForm((p) => ({ ...p, discountValue: e.target.value }))}
                className="h-9.5 px-3 rounded-xl border border-[#dfd9cb] font-bold"
              />
              <button
                type="submit"
                className="h-9.5 px-4 rounded-xl bg-[#100f23] text-[#f3d893] font-extrabold cursor-pointer"
              >
                + Add Rule
              </button>
              <div className="sm:col-span-2 lg:col-span-6 flex flex-wrap items-center gap-4 pt-1 text-[11.5px] font-semibold text-[#5a5449]">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <span>Min Bill ₹:</span>
                  <input
                    type="number"
                    min="0"
                    value={couponForm.minOrderAmount}
                    onChange={(e) => setCouponForm((p) => ({ ...p, minOrderAmount: e.target.value }))}
                    className="w-20 h-7 px-2 rounded-lg border border-[#dfd9cb] font-bold"
                  />
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={couponForm.regularOnly}
                    onChange={(e) => setCouponForm((p) => ({ ...p, regularOnly: e.target.checked }))}
                    className="accent-[#4f28c9]"
                  />
                  <span>Regular customers only (1+ prior visits)</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={couponForm.autoApply}
                    onChange={(e) => setCouponForm((p) => ({ ...p, autoApply: e.target.checked }))}
                    className="accent-[#4f28c9]"
                  />
                  <span>Auto-apply in POS when eligible</span>
                </label>
              </div>
            </form>

            {coupons.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {coupons.map((c) => (
                  <div
                    key={c.id}
                    className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 text-xs ${
                      c.active ? "border-[#e6e0d4] bg-[#fbfaf7]" : "border-slate-200 opacity-55"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-[#100f23] text-[#f3d893] font-mono font-extrabold text-[10.5px]">
                          {c.code}
                        </span>
                        <span className="font-bold text-[#100f23]">{c.title}</span>
                      </div>
                      <div className="text-[11px] text-[#7a7468] mt-1">
                        {c.discountType === "PERCENT" ? `${c.discountValue}% off` : `₹${c.discountValue} off`}
                        {c.minOrderAmount > 0 ? ` · Min ₹${c.minOrderAmount}` : ""}
                        {c.regularOnly ? " · Regulars" : ""}
                        {c.autoApply ? " · Auto-Apply" : ""}
                        {` · Used ${c.usedCount}×`}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void toggleCouponActive(c.id, c.active)}
                        className={`px-2.5 py-1 rounded-lg border text-[10.5px] font-bold cursor-pointer ${
                          c.active
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-white text-slate-600 border-slate-200"
                        }`}
                      >
                        {c.active ? "Active" : "Paused"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteCoupon(c.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Single Source of Truth notice for Google Review URL */}
          <div className="rounded-2xl bg-white border border-[#e6e0d4] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#7a7468]">
                Google Review Destination (4–5★ Redirect)
              </div>
              <div className="text-xs font-bold text-[#100f23] truncate mt-0.5">
                {googleReviewUrl || "Not configured yet"}
              </div>
            </div>
            <Link
              href="/restaurant/outlet"
              className="h-9 px-3.5 rounded-xl border border-[#4f28c9] text-[#4f28c9] text-xs font-extrabold flex items-center justify-center shrink-0 hover:bg-[#f3f0ff]"
            >
              Edit in Outlet Info →
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-2xl bg-white border border-[#e6e0d4] p-4">
              <div className="text-[10.5px] font-bold uppercase text-[#7a7468]">Total Reviews</div>
              <div className="font-heading text-2xl font-extrabold text-[#100f23] mt-1">
                {reviewSummary.total}
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-[#e6e0d4] p-4">
              <div className="text-[10.5px] font-bold uppercase text-[#7a7468]">Avg Rating</div>
              <div className="font-heading text-2xl font-extrabold text-[#c99b3b] mt-1">
                {reviewSummary.avgRating.toFixed(1)}★
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-[#e6e0d4] p-4">
              <div className="text-[10.5px] font-bold uppercase text-[#7a7468]">Sent to Google</div>
              <div className="font-heading text-2xl font-extrabold text-emerald-700 mt-1">
                {reviewSummary.googleRedirects}
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-[#e6e0d4] p-4">
              <div className="text-[10.5px] font-bold uppercase text-[#7a7468]">Private Alerts</div>
              <div className="font-heading text-2xl font-extrabold text-rose-600 mt-1">
                {reviewSummary.lowRatings}
              </div>
            </div>
          </div>

          {/* NFC & QR Smart Cards */}
          <section className="rounded-3xl bg-white border border-[#e6e0d4] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-base font-extrabold text-[#100f23] flex items-center gap-2">
                <Nfc className="w-4 h-4 text-[#c99b3b]" /> Smart NFC &amp; QR Table Cards
              </h2>
              <span className="text-[11px] text-[#7a7468] font-semibold">
                QR works on every phone · NFC writing requires Android Chrome
              </span>
            </div>

            <form onSubmit={createCard} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <input
                placeholder="Card label (e.g. Reception Stand)"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                className="h-9.5 px-3 rounded-xl border border-[#dfd9cb] text-xs font-semibold sm:col-span-2"
              />
              <select
                value={newTarget}
                onChange={(e) => setNewTarget(e.target.value as typeof newTarget)}
                className="h-9.5 px-2.5 rounded-xl border border-[#dfd9cb] bg-white text-xs font-bold"
              >
                <option value="ALL">All (Review + Menu + Loyalty)</option>
                <option value="REVIEW">Review Funnel</option>
                <option value="MENU">Digital Menu</option>
                <option value="LOYALTY">Loyalty Check</option>
              </select>
              <button
                type="submit"
                className="h-9.5 px-4 rounded-xl bg-[#100f23] text-[#f3d893] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Create Card
              </button>
            </form>

            {tables.length > 0 && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#7a7468] font-semibold">Assign table (optional):</span>
                <select
                  value={newTableId}
                  onChange={(e) => setNewTableId(e.target.value)}
                  className="h-8 px-2 rounded-lg border border-[#dfd9cb] bg-white text-xs font-semibold"
                >
                  <option value="">General Counter</option>
                  {tables.map((t) => (
                    <option key={t.id} value={t.id}>{t.label}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {cards.map((c) => {
                const url = getTapUrl(c.token);
                return (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-[#e6e0d4] bg-[#fbfaf7] p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#100f23] flex items-center gap-1.5">
                        <QrCode className="w-3.5 h-3.5 text-[#4f28c9]" /> {c.label}
                      </div>
                      <div className="text-[11px] text-[#7a7468] mt-0.5">
                        {c.targetType} · {c.table ? `Table ${c.table.label}` : "Counter"} ·{" "}
                        {c.scansCount} taps
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => void writeToNfc(c.token)}
                        title="Write to NFC Tag (Android Chrome) / Copy Link"
                        className="h-8 px-2.5 rounded-lg bg-[#100f23] text-[#f3d893] text-[10.5px] font-bold cursor-pointer"
                      >
                        NFC
                      </button>
                      <button
                        onClick={() => {
                          void navigator.clipboard.writeText(url);
                          notify("Tap link copied!");
                        }}
                        className="h-8 w-8 rounded-lg border border-[#dfd9cb] bg-white flex items-center justify-center cursor-pointer"
                        title="Copy Link"
                      >
                        <Copy className="w-3.5 h-3.5 text-[#100f23]" />
                      </button>
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-8 w-8 rounded-lg border border-[#dfd9cb] bg-white flex items-center justify-center"
                        title="Preview"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-[#4f28c9]" />
                      </a>
                      <button
                        onClick={() => void deleteCard(c.id)}
                        className="h-8 w-8 rounded-lg hover:bg-rose-50 text-rose-500 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Private Feedback Inbox */}
          <section className="rounded-3xl bg-white border border-[#e6e0d4] p-6 space-y-3">
            <h2 className="font-heading text-base font-extrabold text-[#100f23]">
              Recent Guest Feedback
            </h2>
            {feedbacks.length === 0 ? (
              <p className="text-xs text-[#7a7468] py-6 text-center">
                Share a Smart NFC / QR card to start collecting reviews &amp; Google ratings.
              </p>
            ) : (
              <div className="divide-y divide-[#f3f0e9]">
                {feedbacks.map((f) => (
                  <div key={f.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                    <div>
                      <div className="font-bold text-[#100f23]">
                        {f.customerName || "Guest"}{" "}
                        <span className="text-[#c99b3b] ml-1">{"★".repeat(f.rating)}</span>
                      </div>
                      {f.comment && <p className="text-[#5a5449] mt-0.5">{f.comment}</p>}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        f.redirectedToGoogle
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-600"
                      }`}
                    >
                      {f.redirectedToGoogle ? "Sent to Google" : "Private Inbox"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
