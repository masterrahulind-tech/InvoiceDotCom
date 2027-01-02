"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRightLeft,
  BellRing,
  CheckCircle2,
  Clock,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Tag,
  Trash2,
  XCircle,
} from "lucide-react";
import { BUSINESS_CATEGORIES, parseBusinessCategories } from "@/lib/entitlements";

interface CategoryRequestRow {
  id: string;
  businessProfileId: string;
  currentVertical: string;
  requestedVertical: string;
  reason: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
  businessProfile: {
    id: string;
    businessName: string;
    vertical: string;
    user: { name: string; email: string | null; phone: string | null };
  };
}

interface AuditEvent {
  id: string;
  kind: string;
  title: string;
  meta: string;
  createdAt: string;
}

interface ExpiringSub {
  id: string;
  businessProfileId: string;
  businessName: string;
  planName: string;
  status: string;
  currentPeriodEnd: string | null;
}

interface PlanOption {
  id: string;
  name: string;
  businessCategory: string;
  priceMonthly: number;
  durationDays?: number;
}

interface CouponRow {
  id: string;
  code: string;
  discountType: "PERCENT" | "FLAT";
  discountValue: number;
  targetCategories?: string;
  targetPlanIds?: string;
  maxUses: number;
  usedCount: number;
  expiresAt: string | null;
  active: boolean;
  createdAt: string;
}

export default function AdminOperationsPage() {
  const [tab, setTab] = useState<"requests" | "audit" | "renewals" | "coupons">("requests");
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [requests, setRequests] = useState<CategoryRequestRow[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [expiringSubs, setExpiringSubs] = useState<ExpiringSub[]>([]);
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [plans, setPlans] = useState<PlanOption[]>([]);

  const [sendingAlerts, setSendingAlerts] = useState(false);
  const [couponForm, setCouponForm] = useState({
    code: "",
    discountType: "PERCENT" as "PERCENT" | "FLAT",
    discountValue: "20",
    targetCategories: "ALL",
    targetPlanIds: "ALL",
    maxUses: "100",
    expiresAt: "",
  });
  const [savingCoupon, setSavingCoupon] = useState(false);
  const [editingCouponId, setEditingCouponId] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, opsRes, coupRes] = await Promise.all([
        fetch("/api/admin/category-requests", { cache: "no-store" }),
        fetch("/api/admin/operations", { cache: "no-store" }),
        fetch("/api/admin/coupons", { cache: "no-store" }),
      ]);
      if (reqRes.ok) {
        const d = await reqRes.json();
        setRequests(d.requests || []);
      }
      if (opsRes.ok) {
        const d = await opsRes.json();
        setAuditEvents(d.auditEvents || []);
        setExpiringSubs(d.expiringSubs || []);
      }
      if (coupRes.ok) {
        const d = await coupRes.json();
        setCoupons(d.coupons || []);
        setPlans(d.plans || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadAll();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadAll]);

  const handleReviewRequest = async (id: string, decision: "APPROVED" | "REJECTED") => {
    const res = await fetch("/api/admin/category-requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, decision }),
    });
    if (res.ok) {
      await loadAll();
      notify(decision === "APPROVED" ? "Category updated & tenant notified!" : "Request declined");
    } else {
      const err = await res.json().catch(() => ({}));
      notify(err.error || "Failed to review request");
    }
  };

  const handleSendRenewalAlerts = async () => {
    setSendingAlerts(true);
    try {
      const res = await fetch("/api/admin/operations", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(`Scanned ${data.scanned || 0} expiring plans · Sent ${data.sentCount || 0} new alerts`);
      } else {
        notify(data.error || "Failed to send renewal alerts");
      }
    } finally {
      setSendingAlerts(false);
    }
  };

  const toggleCouponCategory = (key: string) => {
    setCouponForm((prev) => {
      if (key === "ALL") return { ...prev, targetCategories: "ALL" };
      const parsed = parseBusinessCategories(prev.targetCategories);
      const current = parsed.includes("ALL") ? [] : parsed;
      const next = current.includes(key)
        ? current.filter((c) => c !== key)
        : [...current, key];
      return { ...prev, targetCategories: next.length === 0 ? "ALL" : next.join(",") };
    });
  };

  const toggleCouponPlan = (planId: string) => {
    setCouponForm((prev) => {
      if (planId === "ALL") return { ...prev, targetPlanIds: "ALL" };
      const current =
        !prev.targetPlanIds || prev.targetPlanIds.toUpperCase() === "ALL"
          ? []
          : prev.targetPlanIds.split(",").map((s) => s.trim()).filter(Boolean);
      const next = current.includes(planId)
        ? current.filter((id) => id !== planId)
        : [...current, planId];
      return { ...prev, targetPlanIds: next.length === 0 ? "ALL" : next.join(",") };
    });
  };

  const resetCouponForm = () => {
    setEditingCouponId(null);
    setCouponForm({
      code: "",
      discountType: "PERCENT",
      discountValue: "20",
      targetCategories: "ALL",
      targetPlanIds: "ALL",
      maxUses: "100",
      expiresAt: "",
    });
  };

  const startEditCoupon = (c: CouponRow) => {
    setEditingCouponId(c.id);
    setCouponForm({
      code: c.code,
      discountType: c.discountType,
      discountValue: String(c.discountValue),
      targetCategories: c.targetCategories || "ALL",
      targetPlanIds: c.targetPlanIds || "ALL",
      maxUses: String(c.maxUses ?? 0),
      expiresAt: c.expiresAt ? new Date(c.expiresAt).toISOString().slice(0, 10) : "",
    });
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCoupon(true);
    try {
      const payload = {
        ...(editingCouponId ? { id: editingCouponId } : { active: true }),
        code: couponForm.code.trim().toUpperCase(),
        discountType: couponForm.discountType,
        discountValue: Number(couponForm.discountValue),
        targetCategories: couponForm.targetCategories || "ALL",
        targetPlanIds: couponForm.targetPlanIds || "ALL",
        maxUses: Number(couponForm.maxUses) || 0,
        expiresAt: couponForm.expiresAt || null,
      };
      const res = await fetch("/api/admin/coupons", {
        method: editingCouponId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Failed to ${editingCouponId ? "update" : "create"} coupon`);
      }
      const wasEditing = Boolean(editingCouponId);
      resetCouponForm();
      await loadAll();
      notify(wasEditing ? "Promo coupon updated!" : "Promo coupon created!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not save coupon");
    } finally {
      setSavingCoupon(false);
    }
  };

  const toggleCoupon = async (id: string, active: boolean) => {
    const res = await fetch("/api/admin/coupons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, active: !active }),
    });
    if (res.ok) await loadAll();
  };

  const deleteCoupon = async (id: string) => {
    const res = await fetch(`/api/admin/coupons?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      await loadAll();
      notify("Coupon deleted");
    }
  };

  const pendingReqCount = requests.filter((r) => r.status === "PENDING").length;

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-2xl bg-slate-900 text-amber-300 text-xs font-bold shadow-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}

      {/* Tabs + Refresh */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="hidden md:block" />
        <div className="flex flex-wrap items-center justify-center gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs justify-self-center">
          {(
            [
              { id: "requests", label: "Category Requests", badge: pendingReqCount, icon: ArrowRightLeft },
              { id: "audit", label: "Audit & Activity", badge: 0, icon: Activity },
              { id: "renewals", label: "Renewal Alerts", badge: expiringSubs.length, icon: BellRing },
              { id: "coupons", label: "Promo Coupons", badge: coupons.filter((c) => c.active).length, icon: Tag },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  tab === t.id
                    ? "bg-gradient-to-r from-[#161332] to-[#4f28c9] text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
                {t.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                      tab === t.id ? "bg-white/20 text-white" : "bg-indigo-100 text-indigo-700"
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => void loadAll()}
          className="h-9 px-3.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer justify-self-center md:justify-self-end"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      {/* Tab 1: Category-Change Requests Queue (#3) */}
      {tab === "requests" && (
        <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Category-Change Requests Queue</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Approve or decline business vertical changes requested from Organization Settings.
            </p>
          </div>
          {requests.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
              No category change requests yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {requests.map((r) => (
                <div key={r.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-sm text-slate-900">
                        {r.businessProfile.businessName}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10.5px] font-bold uppercase">
                        {r.currentVertical}
                      </span>
                      <span className="text-slate-400 text-xs">→</span>
                      <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700 text-[10.5px] font-bold uppercase">
                        {r.requestedVertical}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          r.status === "APPROVED"
                            ? "bg-emerald-50 text-emerald-700"
                            : r.status === "REJECTED"
                            ? "bg-rose-50 text-rose-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {r.status}
                      </span>
                    </div>
                    {r.reason && <p className="text-xs text-slate-600">Reason: {r.reason}</p>}
                    <div className="text-[11px] text-slate-400">
                      Owner: {r.businessProfile.user.name} ({r.businessProfile.user.email || r.businessProfile.user.phone || "—"}) ·{" "}
                      {new Date(r.createdAt).toLocaleString("en-IN")}
                    </div>
                  </div>
                  {r.status === "PENDING" && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleReviewRequest(r.id, "REJECTED")}
                        className="h-9 px-3.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleReviewRequest(r.id, "APPROVED")}
                        className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Switch
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Audit & Activity Feed (#4) */}
      {tab === "audit" && (
        <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Platform Audit &amp; Activity Feed</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Latest business signups, subscription changes, and finalized invoices across the platform.
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {auditEvents.map((ev) => (
              <div key={ev.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase shrink-0 ${
                      ev.kind === "TENANT_SIGNUP"
                        ? "bg-emerald-50 text-emerald-700"
                        : ev.kind === "SUBSCRIPTION"
                        ? "bg-indigo-50 text-indigo-700"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {ev.kind.replace("_", " ")}
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">{ev.title}</div>
                    <div className="text-slate-500 truncate">{ev.meta}</div>
                  </div>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">
                  {new Date(ev.createdAt).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Automated Renewal & Expiry Alerts (#5) */}
      {tab === "renewals" && (
        <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Renewal &amp; Expiry Alerts</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Subscriptions expiring within 7 days or past due. Dispatch renewal reminders in one click.
              </p>
            </div>
            <button
              type="button"
              disabled={sendingAlerts}
              onClick={() => void handleSendRenewalAlerts()}
              className="h-9.5 px-4 rounded-xl bg-gradient-to-r from-[#161332] to-[#4f28c9] text-[#f3d893] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <BellRing className="w-3.5 h-3.5" />
              {sendingAlerts ? "Scanning..." : "Send Renewal Alerts Now"}
            </button>
          </div>
          {expiringSubs.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
              All active subscriptions are healthy with more than 7 days remaining.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {expiringSubs.map((s) => (
                <div key={s.id} className="py-3.5 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                    <div>
                      <div className="font-bold text-slate-900">{s.businessName}</div>
                      <div className="text-slate-500">
                        {s.planName} · Status: <strong className="uppercase">{s.status}</strong>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600 font-semibold">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {s.currentPeriodEnd
                      ? new Date(s.currentPeriodEnd).toLocaleDateString("en-IN")
                      : "No end date"}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Promo Coupons Manager (#6) */}
      {tab === "coupons" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveCoupon}
            className="lg:col-span-4 rounded-3xl bg-white border border-slate-200 p-6 shadow-xs space-y-4 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-slate-900">
                {editingCouponId ? "Edit Promo Coupon" : "Create Promo Coupon"}
              </h2>
              {editingCouponId && (
                <button
                  type="button"
                  onClick={resetCouponForm}
                  className="text-[11px] font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Coupon Code *</label>
              <input
                required
                placeholder="e.g. FESTIVE20"
                value={couponForm.code}
                onChange={(e) => setCouponForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 font-extrabold uppercase"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Discount Type</label>
                <select
                  value={couponForm.discountType}
                  onChange={(e) =>
                    setCouponForm((p) => ({ ...p, discountType: e.target.value as "PERCENT" | "FLAT" }))
                  }
                  className="w-full h-10 px-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                >
                  <option value="PERCENT">Percentage (%)</option>
                  <option value="FLAT">Flat (₹)</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Value *</label>
                <input
                  required
                  type="number"
                  min={1}
                  value={couponForm.discountValue}
                  onChange={(e) => setCouponForm((p) => ({ ...p, discountValue: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 font-bold"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Max Uses (0 = ∞)</label>
                <input
                  type="number"
                  min={0}
                  value={couponForm.maxUses}
                  onChange={(e) => setCouponForm((p) => ({ ...p, maxUses: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 font-bold"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Expiry Date</label>
                <input
                  type="date"
                  value={couponForm.expiresAt}
                  onChange={(e) => setCouponForm((p) => ({ ...p, expiresAt: e.target.value }))}
                  className="w-full h-10 px-2.5 rounded-xl border border-slate-200 font-semibold"
                />
              </div>
            </div>

            {/* Product / Plan Eligibility */}
            <div className="space-y-2 pt-1">
              <label className="block font-bold text-slate-600">
                Works on Business Categories
              </label>
              <div className="flex flex-wrap gap-1.5">
                {BUSINESS_CATEGORIES.map((cat) => {
                  const selectedCats = parseBusinessCategories(couponForm.targetCategories);
                  const isAll = couponForm.targetCategories === "ALL";
                  const checked = cat.id === "ALL" ? isAll : !isAll && selectedCats.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleCouponCategory(cat.id)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                        checked
                          ? "bg-[#4f28c9] border-[#4f28c9] text-white"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {checked ? "✓ " : ""}{cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block font-bold text-slate-600">
                Works on Subscription Plans
              </label>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => toggleCouponPlan("ALL")}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                    couponForm.targetPlanIds === "ALL"
                      ? "bg-[#161332] border-[#161332] text-[#f3d893]"
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {couponForm.targetPlanIds === "ALL" ? "✓ " : ""}All Paid Plans
                </button>
                {plans
                  .filter((pl) => pl.priceMonthly > 0)
                  .map((pl) => {
                    const selectedIds =
                      couponForm.targetPlanIds === "ALL"
                        ? []
                        : couponForm.targetPlanIds.split(",").map((s) => s.trim()).filter(Boolean);
                    const checked = selectedIds.includes(pl.id);
                    return (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => toggleCouponPlan(pl.id)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                          checked
                            ? "bg-[#4f28c9] border-[#4f28c9] text-white"
                            : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {checked ? "✓ " : ""}{pl.name} (₹{pl.priceMonthly})
                      </button>
                    );
                  })}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={savingCoupon}
                className="flex-1 h-10 rounded-xl bg-gradient-to-r from-[#161332] to-[#4f28c9] text-[#f3d893] font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {editingCouponId ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" /> {savingCoupon ? "Saving..." : "Save Changes"}
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" /> {savingCoupon ? "Creating..." : "Create Coupon"}
                  </>
                )}
              </button>
              {editingCouponId && (
                <button
                  type="button"
                  onClick={resetCouponForm}
                  className="h-10 px-4 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-8 rounded-3xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
            <h2 className="text-base font-extrabold text-slate-900">Active &amp; Past Coupons ({coupons.length})</h2>
            {coupons.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                No promo coupons created yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {coupons.map((c) => {
                  const catKeys = parseBusinessCategories(c.targetCategories);
                  const catLabels =
                    !c.targetCategories ||
                    c.targetCategories.toUpperCase() === "ALL" ||
                    catKeys.length === 0 ||
                    catKeys.includes("ALL")
                      ? "All Categories"
                      : catKeys
                          .map((k) => BUSINESS_CATEGORIES.find((bc) => bc.id === k)?.label || k)
                          .join(", ");
                  const planIds =
                    !c.targetPlanIds || c.targetPlanIds.toUpperCase() === "ALL"
                      ? []
                      : c.targetPlanIds.split(",").map((s) => s.trim()).filter(Boolean);
                  const planLabels =
                    planIds.length === 0
                      ? "All Paid Plans"
                      : planIds
                          .map((id) => plans.find((pl) => pl.id === id)?.name || id)
                          .join(", ");
                  return (
                  <div key={c.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-amber-300 font-mono font-extrabold">
                          {c.code}
                        </span>
                        <span className="font-bold text-slate-900">
                          {c.discountType === "PERCENT" ? `${c.discountValue}% OFF` : `₹${c.discountValue} OFF`}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            c.active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {c.active ? "Active" : "Paused"}
                        </span>
                      </div>
                      <div className="text-slate-500 mt-1">
                        Used: {c.usedCount} / {c.maxUses === 0 ? "∞" : c.maxUses}
                        {c.expiresAt ? ` · Expires ${new Date(c.expiresAt).toLocaleDateString("en-IN")}` : ""}
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                          Plans: {planLabels}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 text-[10px] font-bold">
                          Categories: {catLabels}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEditCoupon(c)}
                        className={`p-2 rounded-lg border cursor-pointer ${
                          editingCouponId === c.id
                            ? "border-[#4f28c9] bg-indigo-50 text-[#4f28c9]"
                            : "border-slate-200 hover:bg-slate-50 text-slate-700"
                        }`}
                        title="Edit Coupon"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleCoupon(c.id, c.active)}
                        className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
                        title={c.active ? "Pause" : "Activate"}
                      >
                        {c.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteCoupon(c.id)}
                        className="p-2 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
