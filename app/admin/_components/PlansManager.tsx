"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Check,
  Pencil,
  Copy,
  Archive,
  RotateCcw,
  X,
  Loader2,
  CreditCard,
  Users,
  IndianRupee,
  Layers,
  Star,
  Lock,
} from "lucide-react";
import { useAdminToast } from "./AdminToast";
import {
  ALL_SERVICE_KEYS,
  BUSINESS_CATEGORIES,
  CATEGORY_DEFAULT_SERVICES,
  CATEGORY_DEFAULT_SUB_TYPE,
  PLAN_DURATION_OPTIONS,
  PLATFORM_SERVICES,
  SUBSCRIPTION_TYPES,
  getServicesForCategories,
  parseBusinessCategories,
  parseJsonKeyList,
} from "@/lib/entitlements";
import {
  HoldToConfirmButton,
  LiquidHeart,
  ProgressButton,
  RollingNumber,
  StackRecede,
  TiltCard,
} from "@/components/ui/MotionPrimitives";

export interface PlanItem {
  id: string;
  name: string;
  priceMonthly: number;
  priceYearly: number;
  features: string[];
  serviceKeys: string[];
  businessCategory: string;
  subscriptionType: string;
  durationDays?: number;
  invoiceLimitMonthly: number;
  invoiceLimitYearly: number;
  maxUsers: number;
  maxUpiMethods: number;
  active: boolean;
  subscriberCount: number;
  createdAt: string;
}

const FEATURE_PRESETS = [
  "Unlimited GST Invoices",
  "Multi-Branch Support",
  "Team Roles & Permissions",
  "Multi-UPI & Live QR Payments",
  "Neon Realtime Live Sync",
  "WhatsApp & Email Sharing",
  "GSTR-1 & 3B Export",
  "Inventory & Low-Stock Alerts",
  "Party Ledger (IDC CRM)",
  "Custom Invoice Templates",
  "Priority Support",
];

function parseFeaturesRaw(raw: string | string[]): string[] {
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function PlansManager({
  initialPlans,
  autoOpenCreate = false,
}: {
  initialPlans: PlanItem[];
  autoOpenCreate?: boolean;
}) {
  const router = useRouter();
  const { showToast } = useAdminToast();

  const [plans, setPlans] = useState<PlanItem[]>(initialPlans);
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "archived">("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(autoOpenCreate);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [priceMonthly, setPriceMonthly] = useState("499");
  const [priceYearly, setPriceYearly] = useState("4990");
  const [active, setActive] = useState(true);
  const [features, setFeatures] = useState<string[]>([
    "Unlimited GST Invoices",
    "WhatsApp & Email Sharing",
  ]);
  const [serviceKeys, setServiceKeys] = useState<string[]>(ALL_SERVICE_KEYS);
  const [businessCategory, setBusinessCategory] = useState<string>("ALL");
  const [subscriptionType, setSubscriptionType] = useState<string>("CORE");
  const [durationDays, setDurationDays] = useState<string>("30");
  const [invoiceLimitMonthly, setInvoiceLimitMonthly] = useState<string>("0");
  const [invoiceLimitYearly, setInvoiceLimitYearly] = useState<string>("0");
  const [maxUsers, setMaxUsers] = useState<string>("5");
  const [maxUpiMethods, setMaxUpiMethods] = useState<string>("1");
  const [pinnedPlanIds, setPinnedPlanIds] = useState<Set<string>>(new Set());
  const [newFeature, setNewFeature] = useState("");
  const [saving, setSaving] = useState(false);

  const togglePinned = (id: string) => {
    setPinnedPlanIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleServiceKey = (key: string) => {
    setServiceKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const selectedCategories = useMemo(
    () => parseBusinessCategories(businessCategory),
    [businessCategory]
  );

  const toggleCategory = (catId: string) => {
    let nextCats: string[];
    if (catId === "ALL") {
      nextCats = ["ALL"];
    } else {
      const current = selectedCategories.filter((c) => c !== "ALL");
      if (current.includes(catId)) {
        nextCats = current.filter((c) => c !== catId);
      } else {
        nextCats = [...current, catId];
      }
      if (nextCats.length === 0) nextCats = ["ALL"];
    }
    const serialized = nextCats.join(",");
    setBusinessCategory(serialized);

    // Auto-merge default services for the selected categories
    if (nextCats.includes("ALL")) {
      setServiceKeys(ALL_SERVICE_KEYS);
      setSubscriptionType("CORE");
    } else {
      const merged = new Set<string>();
      for (const c of nextCats) {
        for (const s of CATEGORY_DEFAULT_SERVICES[c] || ALL_SERVICE_KEYS) {
          merged.add(s);
        }
      }
      setServiceKeys(Array.from(merged));
      setSubscriptionType(CATEGORY_DEFAULT_SUB_TYPE[nextCats[0]] || "CORE");
    }
  };

  const openCreateModal = () => {
    setEditingPlanId(null);
    setName("");
    setPriceMonthly("499");
    setPriceYearly("4990");
    setActive(true);
    setFeatures(["Unlimited GST Invoices", "WhatsApp & Email Sharing"]);
    setServiceKeys(ALL_SERVICE_KEYS);
    setBusinessCategory("ALL");
    setSubscriptionType("CORE");
    setDurationDays("30");
    setInvoiceLimitMonthly("0");
    setInvoiceLimitYearly("0");
    setMaxUsers("5");
    setMaxUpiMethods("1");
    setNewFeature("");
    setModalOpen(true);
  };

  const openEditModal = (plan: PlanItem) => {
    setEditingPlanId(plan.id);
    setName(plan.name);
    setPriceMonthly(String(plan.priceMonthly));
    setPriceYearly(String(plan.priceYearly));
    setActive(plan.active);
    setFeatures([...plan.features]);
    setServiceKeys(plan.serviceKeys?.length ? [...plan.serviceKeys] : ALL_SERVICE_KEYS);
    setBusinessCategory(plan.businessCategory || "ALL");
    setSubscriptionType(plan.subscriptionType || "CORE");
    setDurationDays(String(plan.durationDays ?? 30));
    setInvoiceLimitMonthly(String(plan.invoiceLimitMonthly ?? 0));
    setInvoiceLimitYearly(String(plan.invoiceLimitYearly ?? 0));
    setMaxUsers(String(plan.maxUsers ?? 1));
    setMaxUpiMethods(String(plan.maxUpiMethods ?? 1));
    setNewFeature("");
    setModalOpen(true);
  };

  const openDuplicateModal = (plan: PlanItem) => {
    setEditingPlanId(null);
    setName(`${plan.name} Copy`);
    setPriceMonthly(String(plan.priceMonthly));
    setPriceYearly(String(plan.priceYearly));
    setActive(true);
    setFeatures([...plan.features]);
    setServiceKeys(plan.serviceKeys?.length ? [...plan.serviceKeys] : ALL_SERVICE_KEYS);
    setBusinessCategory(plan.businessCategory || "ALL");
    setSubscriptionType(plan.subscriptionType || "CORE");
    setDurationDays(String(plan.durationDays ?? 30));
    setInvoiceLimitMonthly(String(plan.invoiceLimitMonthly ?? 0));
    setInvoiceLimitYearly(String(plan.invoiceLimitYearly ?? 0));
    setMaxUsers(String(plan.maxUsers ?? 1));
    setMaxUpiMethods(String(plan.maxUpiMethods ?? 1));
    setNewFeature("");
    setModalOpen(true);
  };

  const stats = useMemo(() => {
    const activePlans = plans.filter((p) => p.active).length;
    const totalSubscribers = plans.reduce((sum, p) => sum + p.subscriberCount, 0);
    const estMrr = plans.reduce((sum, p) => sum + p.priceMonthly * p.subscriberCount, 0);
    const maxPrice = plans.reduce((max, p) => Math.max(max, p.priceMonthly), 0);
    return { activePlans, totalSubscribers, estMrr, maxPrice };
  }, [plans]);

  const topPlanId = useMemo(() => {
    let best: PlanItem | null = null;
    for (const p of plans) {
      if (p.subscriberCount > 0 && (!best || p.subscriberCount > best.subscriberCount)) {
        best = p;
      }
    }
    return best?.id ?? null;
  }, [plans]);

  const filteredPlans = useMemo(() => {
    return plans.filter((p) => {
      if (statusFilter === "active" && !p.active) return false;
      if (statusFilter === "archived" && p.active) return false;
      return true;
    });
  }, [plans, statusFilter]);

  const addFeature = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    if (features.includes(trimmed)) return;
    setFeatures((prev) => [...prev, trimmed]);
    setNewFeature("");
  };

  const removeFeature = (index: number) => {
    setFeatures((prev) => prev.filter((_, i) => i !== index));
  };

  const handleApplyTwoMonthsFree = () => {
    const monthly = Number(priceMonthly);
    if (!Number.isFinite(monthly) || monthly < 0) return;
    setPriceYearly(String(Math.round(monthly * 10)));
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    const monthlyNum = Number(priceMonthly);
    const yearlyNum = Number(priceYearly);

    if (!name.trim() || name.trim().length < 2) {
      showToast({ variant: "error", title: "Plan name is required (min 2 chars)" });
      return;
    }
    if (!Number.isFinite(monthlyNum) || monthlyNum < 0 || !Number.isFinite(yearlyNum) || yearlyNum < 0) {
      showToast({ variant: "error", title: "Prices must be valid non-negative numbers" });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        priceMonthly: monthlyNum,
        priceYearly: Number(durationDays) === 365 ? yearlyNum : 0,
        features,
        serviceKeys,
        businessCategory,
        subscriptionType,
        durationDays: Math.max(1, Math.round(Number(durationDays) || 30)),
        invoiceLimitMonthly: Math.max(0, Math.round(Number(invoiceLimitMonthly) || 0)),
        invoiceLimitYearly: Math.max(0, Math.round(Number(invoiceLimitYearly) || 0)),
        maxUsers: Math.max(0, Math.round(Number(maxUsers) || 0)),
        maxUpiMethods: Math.max(0, Math.round(Number(maxUpiMethods) || 0)),
        active,
      };

      const res = await fetch(
        editingPlanId ? `/api/admin/plans/${editingPlanId}` : "/api/admin/plans",
        {
          method: editingPlanId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save plan");

      const parsedServices = parseJsonKeyList(json.plan.serviceKeys, ALL_SERVICE_KEYS);
      const saved: PlanItem = {
        id: json.plan.id,
        name: json.plan.name,
        priceMonthly: json.plan.priceMonthly,
        priceYearly: json.plan.priceYearly,
        features: parseFeaturesRaw(json.plan.features),
        serviceKeys: parsedServices.length > 0 ? parsedServices : ALL_SERVICE_KEYS,
        businessCategory: json.plan.businessCategory || "ALL",
        subscriptionType: json.plan.subscriptionType || "CORE",
        invoiceLimitMonthly: json.plan.invoiceLimitMonthly ?? 0,
        invoiceLimitYearly: json.plan.invoiceLimitYearly ?? 0,
        maxUsers: json.plan.maxUsers ?? 1,
        maxUpiMethods: json.plan.maxUpiMethods ?? 1,
        active: json.plan.active,
        subscriberCount: json.plan._count?.subscriptions ?? 0,
        createdAt: json.plan.createdAt,
      };

      if (editingPlanId) {
        setPlans((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
        showToast({ variant: "success", title: "Plan updated", description: saved.name });
      } else {
        setPlans((prev) => [...prev, saved].sort((a, b) => a.priceMonthly - b.priceMonthly));
        showToast({ variant: "success", title: "New plan created", description: saved.name });
      }

      setModalOpen(false);
      router.refresh();
    } catch (err) {
      showToast({
        variant: "error",
        title: "Could not save plan",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (plan: PlanItem) => {
    setBusyId(plan.id);
    try {
      const res = await fetch(`/api/admin/plans/${plan.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !plan.active }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update status");

      setPlans((prev) =>
        prev.map((p) => (p.id === plan.id ? { ...p, active: !plan.active } : p))
      );
      showToast({
        variant: "success",
        title: !plan.active ? "Plan restored" : "Plan archived",
        description: `${plan.name} is now ${!plan.active ? "active" : "archived"}.`,
      });
      router.refresh();
    } catch (err) {
      showToast({
        variant: "error",
        title: "Status update failed",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeletePlan = async (plan: PlanItem) => {
    if (plan.subscriberCount > 0) {
      showToast({
        variant: "error",
        title: "Plan has active subscribers",
        description: "Archive this plan instead of deleting it.",
      });
      return;
    }

    const ok = window.confirm(`Permanently delete the "${plan.name}" plan?`);
    if (!ok) return;

    setBusyId(plan.id);
    try {
      const res = await fetch(`/api/admin/plans/${plan.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete plan");

      setPlans((prev) => prev.filter((p) => p.id !== plan.id));
      showToast({ variant: "success", title: "Plan deleted", description: plan.name });
      router.refresh();
    } catch (err) {
      showToast({
        variant: "error",
        title: "Could not delete plan",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto space-y-6">
      {/* ═══════ Header + Primary Controls ═══════ */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Subscription Plans
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Design pricing tiers, configure billing entitlements, and monitor subscriber adoption.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] hover:from-[#5a25d1] hover:to-[#1d4ed8] text-white text-sm font-bold shadow-lg shadow-indigo-500/25 transition-all active:scale-[0.98] cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Create New Plan
        </button>
      </div>

      {/* ═══════ KPI Summary Strip ═══════ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: "Active Plans", value: stats.activePlans, icon: Layers, cls: "bg-indigo-50 text-indigo-600" },
          { label: "Total Subscribers", value: stats.totalSubscribers, icon: Users, cls: "bg-blue-50 text-blue-600" },
          {
            label: "Est. Plan MRR",
            value: `₹${Math.round(stats.estMrr).toLocaleString("en-IN")}`,
            icon: IndianRupee,
            cls: "bg-emerald-50 text-emerald-600",
          },
          {
            label: "Top Monthly Tier",
            value: `₹${Math.round(stats.maxPrice).toLocaleString("en-IN")}`,
            icon: CreditCard,
            cls: "bg-violet-50 text-violet-600",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {card.label}
                </p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                  {card.value}
                </p>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.cls}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* ═══════ Billing Cycle & Status Toolbar ═══════ */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white rounded-2xl p-3 border border-slate-200/80 shadow-xs">
        <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/70 self-start">
          {(["all", "active", "archived"] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                statusFilter === st
                  ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/70"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex p-1 rounded-xl bg-indigo-50 border border-indigo-200/60">
            <button
              onClick={() => setBillingCycle("monthly")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                billingCycle === "monthly"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-indigo-700 hover:bg-indigo-100/70"
              }`}
            >
              Monthly View
            </button>
            <button
              onClick={() => setBillingCycle("yearly")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                billingCycle === "yearly"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-indigo-700 hover:bg-indigo-100/70"
              }`}
            >
              Yearly View
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                  billingCycle === "yearly"
                    ? "bg-white/20 text-white"
                    : "bg-emerald-100 text-emerald-700"
                }`}
              >
                Save %
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ═══════ Plans Card Grid ═══════ */}
      <StackRecede active={modalOpen}>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredPlans.map((plan) => {
          const annualFull = plan.priceMonthly * 12;
          const savingsPct =
            annualFull > 0 && plan.priceYearly < annualFull
              ? Math.round(((annualFull - plan.priceYearly) / annualFull) * 100)
              : 0;
          const isTop = plan.id === topPlanId;
          const isBusy = busyId === plan.id;

          return (
            <TiltCard
              key={plan.id}
              className={`relative flex flex-col bg-white rounded-3xl p-6 border transition-all shadow-sm hover:shadow-lg ${
                isTop
                  ? "border-indigo-400 ring-2 ring-indigo-500/15"
                  : plan.active
                  ? "border-slate-200/80 hover:border-indigo-200"
                  : "border-dashed border-slate-300 opacity-75"
              }`}
            >
              {isTop && (
                <div className="absolute -top-3 left-6 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white text-[10px] font-bold uppercase tracking-wider shadow-md">
                  <Star className="w-3 h-3 fill-current" /> Most Popular
                </div>
              )}

              {/* Card Top Row */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">{plan.name}</h3>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                        plan.active
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          plan.active ? "bg-emerald-500" : "bg-slate-400"
                        }`}
                      />
                      {plan.active ? "Active" : "Archived"}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                      <Users className="w-3 h-3" /> {plan.subscriberCount} subscriber
                      {plan.subscriberCount !== 1 ? "s" : ""}
                    </span>
                  </div>
                </div>
              </div>

              {/* Price Display */}
              <div className="mt-5 pb-5 border-b border-slate-100">
                <div className="flex items-baseline gap-1.5">
                  <RollingNumber
                    value={
                      plan.durationDays === 365
                        ? plan.priceYearly || plan.priceMonthly
                        : billingCycle === "yearly" && plan.priceYearly > 0
                        ? plan.priceYearly
                        : plan.priceMonthly
                    }
                    prefix="₹"
                    className="text-4xl font-black tracking-tight text-slate-900"
                  />
                  <span className="text-sm font-semibold text-slate-400">
                    /
                    {plan.durationDays === 365 || (billingCycle === "yearly" && plan.priceYearly > 0)
                      ? "year"
                      : plan.durationDays === 90
                      ? "3 months"
                      : plan.durationDays === 180
                      ? "6 months"
                      : "month"}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                  <span>
                    {plan.durationDays === 90
                      ? "3-Month fixed validity (Yearly disabled)"
                      : plan.durationDays === 180
                      ? "6-Month fixed validity (Yearly disabled)"
                      : plan.durationDays === 365
                      ? "1-Year annual validity"
                      : "1-Month validity"}
                  </span>
                  {savingsPct > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-200/70">
                      Save {savingsPct}%
                    </span>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 text-[10px] font-bold border border-violet-200/70">
                    {SUBSCRIPTION_TYPES.find((t) => t.id === plan.subscriptionType)?.label || "Core Billing"}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold border border-indigo-200/70">
                    {BUSINESS_CATEGORIES.find((c) => c.id === plan.businessCategory)?.label || "All Categories"}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                    {plan.invoiceLimitMonthly > 0 ? `${plan.invoiceLimitMonthly} inv/mo` : "Unlimited inv/mo"}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                    {plan.invoiceLimitYearly > 0 ? `${plan.invoiceLimitYearly} inv/yr` : "Unlimited inv/yr"}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                    {plan.maxUsers > 0 ? `${plan.maxUsers} users` : "Unlimited users"}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200/70">
                    {plan.maxUpiMethods > 0 ? `${plan.maxUpiMethods} UPI/Pay` : "Unlimited UPI/Pay"}
                  </span>
                </div>
              </div>

              {/* Features List & Active Services */}
              <div className="flex-1 py-5 space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Active Services ({plan.serviceKeys?.length ?? ALL_SERVICE_KEYS.length}/{ALL_SERVICE_KEYS.length})
                    </p>
                    <LiquidHeart
                      active={pinnedPlanIds.has(plan.id)}
                      onToggle={() => togglePinned(plan.id)}
                      label="Pin popular plan"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {getServicesForCategories(parseBusinessCategories(plan.businessCategory)).map((srv) => {
                      const enabled = (plan.serviceKeys ?? ALL_SERVICE_KEYS).includes(srv.key);
                      return (
                        <span
                          key={srv.key}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                            enabled
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                              : "bg-slate-50 text-slate-400 border-slate-200/70 line-through"
                          }`}
                        >
                          {enabled ? <Check className="w-2.5 h-2.5" /> : <Lock className="w-2.5 h-2.5" />}
                          {srv.label}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2.5">
                    Plan Highlights ({plan.features.length})
                  </p>
                  <ul className="space-y-2">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-slate-600">
                        <span className="w-4.5 h-4.5 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Action Buttons Footer */}
              <div className="pt-4 border-t border-slate-100 flex items-center gap-2">
                <button
                  onClick={() => openEditModal(plan)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-bold transition-all active:scale-[0.96] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit Plan
                </button>
                <button
                  onClick={() => openDuplicateModal(plan)}
                  title="Duplicate plan"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-indigo-50 hover:border-indigo-200 text-slate-600 hover:text-indigo-600 transition-all active:scale-[0.96] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleToggleActive(plan)}
                  disabled={isBusy}
                  title={plan.active ? "Archive plan" : "Restore plan"}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-amber-50 hover:border-amber-200 text-slate-600 hover:text-amber-700 transition-all active:scale-[0.96] cursor-pointer disabled:opacity-50"
                >
                  {isBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : plan.active ? (
                    <Archive className="w-3.5 h-3.5" />
                  ) : (
                    <RotateCcw className="w-3.5 h-3.5" />
                  )}
                </button>
                <HoldToConfirmButton
                  label="Hold"
                  holdingLabel="..."
                  onConfirm={() => handleDeletePlan(plan)}
                  disabled={isBusy || plan.subscriberCount > 0}
                  className="px-2.5 h-9 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-[11px] font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                />
              </div>
            </TiltCard>
          );
        })}

        {filteredPlans.length === 0 && (
          <div className="col-span-full py-16 px-6 flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-3xl bg-white/70 text-center">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
              <CreditCard className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-900">
              {statusFilter === "all" ? "No Subscription Plans Yet" : `No ${statusFilter} plans`}
            </h3>
            <p className="text-sm text-slate-500 mt-1.5 max-w-sm">
              {statusFilter === "all"
                ? "Create your first pricing tier to start assigning subscriptions and tracking MRR."
                : "Try switching the status filter or create a new subscription plan."}
            </p>
            <button
              onClick={openCreateModal}
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white text-sm font-bold shadow-md shadow-indigo-500/25 hover:opacity-95 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Create Plan
            </button>
          </div>
        )}
      </div>
      </StackRecede>

      {/* ═══════ Create / Edit Plan Modal ═══════ */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {editingPlanId ? "Edit Subscription Plan" : "Create Subscription Plan"}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure pricing, status, and included plan features.
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-200/60 transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSavePlan} className="overflow-y-auto p-6 space-y-5 flex-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Plan Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Growth Pro"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {Number(durationDays) === 90
                      ? "3-Month Plan Price (₹)"
                      : Number(durationDays) === 180
                      ? "6-Month Plan Price (₹)"
                      : Number(durationDays) === 365
                      ? "Monthly Equivalent (Optional ₹)"
                      : "Monthly Price (₹)"}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required={Number(durationDays) !== 365}
                    value={priceMonthly}
                    onChange={(e) => setPriceMonthly(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className={Number(durationDays) !== 365 ? "opacity-50" : ""}>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Yearly Price (₹)
                    </label>
                    {Number(durationDays) === 365 ? (
                      <button
                        type="button"
                        onClick={handleApplyTwoMonthsFree}
                        className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
                      >
                        Set 2 mo free
                      </button>
                    ) : (
                      <span className="text-[10px] font-semibold text-slate-400">
                        Only for 1-Year plans
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    disabled={Number(durationDays) !== 365}
                    value={Number(durationDays) !== 365 ? "0" : priceYearly}
                    onChange={(e) => setPriceYearly(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:border-indigo-500 disabled:bg-slate-100 disabled:cursor-not-allowed"
                  />
                </div>
              </div>

              {/* Active Toggle */}
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div>
                  <div className="text-xs font-bold text-slate-800">Active & Assignable</div>
                  <div className="text-[11px] text-slate-500">
                    Archived plans are hidden from new tenant onboarding.
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={active}
                  onClick={() => setActive((v) => !v)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                    active ? "bg-emerald-500" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      active ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              {/* Business Category, Subscription Type & Quotas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-indigo-50/40 border border-indigo-200/60">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Subscription Type
                  </label>
                  <select
                    value={subscriptionType}
                    onChange={(e) => setSubscriptionType(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
                  >
                    {SUBSCRIPTION_TYPES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Plan Validity / Duration
                  </label>
                  <select
                    value={durationDays}
                    onChange={(e) => setDurationDays(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
                  >
                    {PLAN_DURATION_OPTIONS.map((opt) => (
                      <option key={opt.days} value={String(opt.days)}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Target Business Categories (Select one or more)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {BUSINESS_CATEGORIES.map((cat) => {
                      const isChecked =
                        cat.id === "ALL"
                          ? selectedCategories.includes("ALL")
                          : !selectedCategories.includes("ALL") && selectedCategories.includes(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => toggleCategory(cat.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                            isChecked
                              ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                              : "bg-white text-slate-600 border-slate-200 hover:border-indigo-300"
                          }`}
                        >
                          <span
                            className={`w-3.5 h-3.5 rounded flex items-center justify-center border text-[9px] ${
                              isChecked
                                ? "bg-white text-indigo-600 border-white"
                                : "border-slate-300 bg-slate-50"
                            }`}
                          >
                            {isChecked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </span>
                          <span>{cat.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Invoices / Month (0 = Unlimited)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={invoiceLimitMonthly}
                    onChange={(e) => setInvoiceLimitMonthly(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Invoices / Year (0 = Unlimited)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={invoiceLimitYearly}
                    onChange={(e) => setInvoiceLimitYearly(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Max Team Users (0 = Unlimited)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={maxUsers}
                    onChange={(e) => setMaxUsers(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Max UPI / Pay Methods (0 = Unlim)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={maxUpiMethods}
                    onChange={(e) => setMaxUpiMethods(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Features Builder */}
              <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-700">
                  Included Features ({features.length})
                </label>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newFeature}
                    onChange={(e) => setNewFeature(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addFeature(newFeature);
                      }
                    }}
                    placeholder="Add a feature (press Enter)..."
                    className="flex-1 h-9 px-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => addFeature(newFeature)}
                    className="px-3.5 h-9 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Add
                  </button>
                </div>

                {/* Preset Quick-Add Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {FEATURE_PRESETS.filter((p) => !features.includes(p))
                    .slice(0, 6)
                    .map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => addFeature(preset)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-semibold border border-indigo-200/60 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3 h-3" /> {preset}
                      </button>
                    ))}
                </div>

                {/* Current Features List */}
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {features.map((feat, idx) => (
                    <div
                      key={`${feat}-${idx}`}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70 text-xs text-slate-800"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span className="truncate font-medium">{feat}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFeature(idx)}
                        className="text-slate-400 hover:text-rose-600 p-0.5 rounded cursor-pointer"
                        aria-label={`Remove ${feat}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                {/* Platform Services Access Matrix */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Included Services &amp; Restrictions ({serviceKeys.length}/{ALL_SERVICE_KEYS.length})
                    </label>
                    <div className="flex items-center gap-2 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setServiceKeys(ALL_SERVICE_KEYS)}
                        className="text-indigo-600 hover:underline cursor-pointer"
                      >
                        Enable All
                      </button>
                      <button
                        type="button"
                        onClick={() => setServiceKeys([])}
                        className="text-rose-600 hover:underline cursor-pointer"
                      >
                        Restrict All
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto p-2 rounded-xl bg-slate-50 border border-slate-200/80">
                    {getServicesForCategories(selectedCategories).map((srv) => {
                      const on = serviceKeys.includes(srv.key);
                      return (
                        <button
                          key={srv.key}
                          type="button"
                          onClick={() => toggleServiceKey(srv.key)}
                          className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-left text-xs font-semibold transition-all active:scale-[0.97] cursor-pointer ${
                            on
                              ? "bg-white border-emerald-200 text-slate-900 shadow-xs"
                              : "bg-slate-100/60 border-slate-200 text-slate-400"
                          }`}
                        >
                          <span className="truncate">{srv.label}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9.5px] font-extrabold uppercase ${
                              on
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-rose-100 text-rose-600"
                            }`}
                          >
                            {on ? "Active" : "Restricted"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Footer Buttons */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <ProgressButton
                  type="submit"
                  loading={saving}
                  idleLabel={editingPlanId ? "Save Changes" : "Create Plan"}
                  loadingLabel="Saving Plan..."
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] hover:opacity-95 text-white text-sm font-bold shadow-md shadow-indigo-500/25"
                />
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
