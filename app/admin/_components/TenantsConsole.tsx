"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  CheckCircle2,
  XCircle,
  Download,
  Building2,
  ShieldCheck,
  ShieldAlert,
  CreditCard,
  Copy,
  X,
  Loader2,
  FileText,
  Users,
  Package,
  GitBranch,
  RotateCcw,
  SlidersHorizontal,
  Phone,
  Mail,
  Calendar,
  MapPin,
  Monitor,
  Globe,
  Activity,
} from "lucide-react";
import { useAdminToast } from "./AdminToast";
import { getServicesForVertical, parseJsonKeyList, planMatchesCategory } from "@/lib/entitlements";
import {
  GlideTabs,
  ProgressButton,
  RollingNumber,
  SharedDrawer,
  SkeletonHandoff,
} from "@/components/ui/MotionPrimitives";

export interface TenantItem {
  id: string;
  businessName: string;
  businessType: string;
  vertical: string;
  gstin: string | null;
  pan: string | null;
  stateCode: string | null;
  address: string | null;
  isVerified: boolean;
  createdAt: string;
  owner: {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
  };
  subscription: {
    id: string;
    planId: string;
    planName: string;
    priceMonthly?: number;
    status: string;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
    customServices?: string[];
    restrictedServices?: string[];
    customInvoiceLimitMonthly?: number | null;
    customInvoiceLimitYearly?: number | null;
    customMaxUsers?: number | null;
    customMaxUpiMethods?: number | null;
  } | null;
  counts: {
    invoices: number;
    clients: number;
    items: number;
    branches: number;
    members?: number;
  };
}

export interface PlanOption {
  id: string;
  name: string;
  priceMonthly: number;
  active: boolean;
  businessCategory?: string;
}

interface TenantsConsoleProps {
  initialTenants: TenantItem[];
  plans: PlanOption[];
  initialStatus?: string;
  initialVertical?: string;
  initialTenantId?: string;
}

export function TenantsConsole({
  initialTenants,
  plans,
  initialStatus = "all",
  initialVertical = "all",
  initialTenantId,
}: TenantsConsoleProps) {
  const router = useRouter();
  const { showToast } = useAdminToast();

  const [tenants, setTenants] = useState<TenantItem[]>(initialTenants);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "verified" | "unverified" | "subscribed">(
    initialStatus === "verified" || initialStatus === "unverified" || initialStatus === "subscribed"
      ? initialStatus
      : "all"
  );
  const [verticalFilter, setVerticalFilter] = useState(initialVertical || "all");
  const [planFilter, setPlanFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"newest" | "invoices" | "name">("newest");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkLoading, setBulkLoading] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Drawer state
  const [activeTenantId, setActiveTenantId] = useState<string | null>(
    initialTenantId && initialTenants.some((t) => t.id === initialTenantId) ? initialTenantId : null
  );
  const activeTenant = useMemo(
    () => tenants.find((t) => t.id === activeTenantId) ?? null,
    [tenants, activeTenantId]
  );

  // Subscription edit form inside drawer
  const [draftPlanId, setDraftPlanId] = useState<string>(
    activeTenant?.subscription?.planId ?? ""
  );
  const [draftSubStatus, setDraftSubStatus] = useState<string>(
    activeTenant?.subscription?.status ?? "active"
  );
  const [draftPeriodDays, setDraftPeriodDays] = useState<number>(30);
  const [draftCancelEnd, setDraftCancelEnd] = useState<boolean>(
    activeTenant?.subscription?.cancelAtPeriodEnd ?? false
  );
  const [draftCustomServices, setDraftCustomServices] = useState<string[]>(
    activeTenant?.subscription?.customServices ?? []
  );
  const [draftRestrictedServices, setDraftRestrictedServices] = useState<string[]>(
    activeTenant?.subscription?.restrictedServices ?? []
  );
  const [draftCustomMonthLimit, setDraftCustomMonthLimit] = useState<string>(
    activeTenant?.subscription?.customInvoiceLimitMonthly != null
      ? String(activeTenant.subscription.customInvoiceLimitMonthly)
      : ""
  );
  const [draftCustomYearLimit, setDraftCustomYearLimit] = useState<string>(
    activeTenant?.subscription?.customInvoiceLimitYearly != null
      ? String(activeTenant.subscription.customInvoiceLimitYearly)
      : ""
  );
  const [draftCustomMaxUsers, setDraftCustomMaxUsers] = useState<string>(
    activeTenant?.subscription?.customMaxUsers != null
      ? String(activeTenant.subscription.customMaxUsers)
      : ""
  );
  const [draftCustomMaxUpi, setDraftCustomMaxUpi] = useState<string>(
    activeTenant?.subscription?.customMaxUpiMethods != null
      ? String(activeTenant.subscription.customMaxUpiMethods)
      : ""
  );
  const [draftVertical, setDraftVertical] = useState<string>(
    activeTenant?.vertical ?? "other"
  );
  const [drawerTab, setDrawerTab] = useState<"overview" | "services" | "telemetry">("overview");
  const [showAllCategoryPlans, setShowAllCategoryPlans] = useState(false);
  const [telemetryLoading, setTelemetryLoading] = useState(false);
  const [telemetryLogs, setTelemetryLogs] = useState<
    Array<{
      id: string;
      eventType: string;
      ipAddress: string | null;
      deviceName: string | null;
      location: string | null;
      amount: number | null;
      metadata?: string | null;
      createdAt: string;
    }>
  >([]);
  const [subscriptionHistory, setSubscriptionHistory] = useState<
    Array<{
      id: string;
      eventType: string;
      amount: number | null;
      metadata?: string | null;
      createdAt: string;
    }>
  >([]);
  const [tenantPayments, setTenantPayments] = useState<
    Array<{ id: string; amount: number; mode: string; transactionRef: string | null; paidAt: string }>
  >([]);
  const [savingDrawer, setSavingDrawer] = useState(false);

  const openDrawer = (tenant: TenantItem) => {
    setActiveTenantId(tenant.id);
    setDrawerTab("overview");
    setDraftPlanId(tenant.subscription?.planId ?? "");
    setDraftSubStatus(tenant.subscription?.status ?? "active");
    setDraftPeriodDays(30);
    setDraftCancelEnd(tenant.subscription?.cancelAtPeriodEnd ?? false);
    setDraftCustomServices(tenant.subscription?.customServices ?? []);
    setDraftRestrictedServices(tenant.subscription?.restrictedServices ?? []);
    setDraftCustomMonthLimit(
      tenant.subscription?.customInvoiceLimitMonthly != null
        ? String(tenant.subscription.customInvoiceLimitMonthly)
        : ""
    );
    setDraftCustomYearLimit(
      tenant.subscription?.customInvoiceLimitYearly != null
        ? String(tenant.subscription.customInvoiceLimitYearly)
        : ""
    );
    setDraftCustomMaxUsers(
      tenant.subscription?.customMaxUsers != null
        ? String(tenant.subscription.customMaxUsers)
        : ""
    );
    setDraftCustomMaxUpi(
      tenant.subscription?.customMaxUpiMethods != null
        ? String(tenant.subscription.customMaxUpiMethods)
        : ""
    );
    setDraftVertical(tenant.vertical || "other");
    setTelemetryLoading(true);
    setSubscriptionHistory([]);
    fetch(`/api/admin/tenants/${tenant.id}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setTelemetryLogs(d.telemetry || []);
          setSubscriptionHistory(d.subscriptionHistory || []);
          setTenantPayments(d.payments || []);
        }
      })
      .catch(() => {})
      .finally(() => setTelemetryLoading(false));
  };

  const setServiceOverride = (key: string, mode: "default" | "allow" | "restrict") => {
    setDraftCustomServices((prev) => {
      const clean = prev.filter((k) => k !== key);
      return mode === "allow" ? [...clean, key] : clean;
    });
    setDraftRestrictedServices((prev) => {
      const clean = prev.filter((k) => k !== key);
      return mode === "restrict" ? [...clean, key] : clean;
    });
  };

  const verticals = useMemo(
    () => Array.from(new Set(tenants.map((t) => t.vertical).filter(Boolean))).sort(),
    [tenants]
  );

  const stats = useMemo(() => {
    const total = tenants.length;
    const verified = tenants.filter((t) => t.isVerified).length;
    const unverified = total - verified;
    const subscribed = tenants.filter((t) => t.subscription && t.subscription.status !== "cancelled").length;
    return { total, verified, unverified, subscribed };
  }, [tenants]);

  const filteredTenants = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = tenants.filter((t) => {
      if (statusFilter === "verified" && !t.isVerified) return false;
      if (statusFilter === "unverified" && t.isVerified) return false;
      if (statusFilter === "subscribed" && (!t.subscription || t.subscription.status === "cancelled")) {
        return false;
      }
      if (verticalFilter !== "all" && t.vertical !== verticalFilter) return false;
      if (planFilter === "free" && t.subscription) return false;
      if (planFilter !== "all" && planFilter !== "free" && t.subscription?.planId !== planFilter) {
        return false;
      }
      if (q) {
        const hay = [
          t.businessName,
          t.gstin,
          t.owner.name,
          t.owner.phone,
          t.owner.email,
          t.vertical,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === "invoices") return b.counts.invoices - a.counts.invoices;
      if (sortBy === "name") return a.businessName.localeCompare(b.businessName);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return list;
  }, [tenants, search, statusFilter, verticalFilter, planFilter, sortBy]);

  const hasFilters =
    search !== "" || statusFilter !== "all" || verticalFilter !== "all" || planFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setVerticalFilter("all");
    setPlanFilter("all");
    setSortBy("newest");
  };

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      showToast({ variant: "info", title: `Copied ${label}`, description: value });
    } catch {
      showToast({ variant: "error", title: "Could not copy to clipboard" });
    }
  };

  const updateTenantLocal = (id: string, serverTenant: Record<string, unknown>) => {
    setTenants((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const sub = serverTenant.subscription as
          | {
              id: string;
              planId: string;
              status: string;
              currentPeriodEnd: string | null;
              cancelAtPeriodEnd: boolean;
              plan?: { name: string };
              customServices?: string | null;
              restrictedServices?: string | null;
            }
          | null
          | undefined;
        return {
          ...t,
          isVerified:
            typeof serverTenant.isVerified === "boolean"
              ? serverTenant.isVerified
              : t.isVerified,
          subscription:
            sub === null
              ? null
              : sub
              ? {
                  id: sub.id,
                  planId: sub.planId,
                  planName: sub.plan?.name ?? "Assigned Plan",
                  status: sub.status,
                  currentPeriodEnd: sub.currentPeriodEnd,
                  cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
                  customServices: parseJsonKeyList(sub.customServices, []),
                  restrictedServices: parseJsonKeyList(sub.restrictedServices, []),
                }
              : t.subscription,
        };
      })
    );
  };

  const handleQuickVerify = async (tenant: TenantItem, targetState: boolean) => {
    setTogglingId(tenant.id);
    try {
      const res = await fetch(`/api/admin/tenants/${tenant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isVerified: targetState }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Update failed");

      updateTenantLocal(tenant.id, json.tenant);
      showToast({
        variant: "success",
        title: targetState ? "Tenant verified" : "Verification revoked",
        description: `${tenant.businessName} is now ${targetState ? "verified" : "unverified"}.`,
      });
      router.refresh();
    } catch (err) {
      showToast({
        variant: "error",
        title: "Verification update failed",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleBulkVerify = async (targetState: boolean) => {
    if (selectedIds.size === 0) return;
    setBulkLoading(true);
    try {
      const ids = Array.from(selectedIds);
      const results = await Promise.all(
        ids.map((id) =>
          fetch(`/api/admin/tenants/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ isVerified: targetState }),
          }).then(async (r) => ({ id, ok: r.ok, json: await r.json() }))
        )
      );

      let successCount = 0;
      for (const r of results) {
        if (r.ok) {
          successCount += 1;
          updateTenantLocal(r.id, r.json.tenant);
        }
      }

      setSelectedIds(new Set());
      showToast({
        variant: successCount > 0 ? "success" : "error",
        title: `${successCount} tenant(s) ${targetState ? "verified" : "unverified"}`,
      });
      router.refresh();
    } catch {
      showToast({ variant: "error", title: "Bulk action failed" });
    } finally {
      setBulkLoading(false);
    }
  };

  const handleSaveSubscription = async () => {
    if (!activeTenant) return;
    setSavingDrawer(true);
    try {
      const res = await fetch(`/api/admin/tenants/${activeTenant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vertical: draftVertical,
          subscription: {
            planId: draftPlanId || null,
            status: draftSubStatus,
            periodDays: draftPeriodDays,
            cancelAtPeriodEnd: draftCancelEnd,
            customServices: draftCustomServices,
            restrictedServices: draftRestrictedServices,
            customInvoiceLimitMonthly:
              draftCustomMonthLimit.trim() === "" ? null : Math.max(0, Math.round(Number(draftCustomMonthLimit) || 0)),
            customInvoiceLimitYearly:
              draftCustomYearLimit.trim() === "" ? null : Math.max(0, Math.round(Number(draftCustomYearLimit) || 0)),
            customMaxUsers:
              draftCustomMaxUsers.trim() === "" ? null : Math.max(0, Math.round(Number(draftCustomMaxUsers) || 0)),
            customMaxUpiMethods:
              draftCustomMaxUpi.trim() === "" ? null : Math.max(0, Math.round(Number(draftCustomMaxUpi) || 0)),
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save subscription");

      updateTenantLocal(activeTenant.id, json.tenant);
      showToast({
        variant: "success",
        title: "Subscription updated",
        description: draftPlanId
          ? `Assigned plan saved for ${activeTenant.businessName}.`
          : `${activeTenant.businessName} moved to Free Trial.`,
      });
      router.refresh();
    } catch (err) {
      showToast({
        variant: "error",
        title: "Failed to save subscription",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setSavingDrawer(false);
    }
  };

  const handleExportCsv = () => {
    const header = [
      "Business Name",
      "Owner Name",
      "Phone",
      "Email",
      "GSTIN",
      "Vertical",
      "Verified",
      "Plan",
      "Subscription Status",
      "Invoices",
      "Clients",
      "Joined",
    ];
    const rows = filteredTenants.map((t) => [
      t.businessName,
      t.owner.name,
      t.owner.phone ?? "",
      t.owner.email ?? "",
      t.gstin ?? "",
      t.vertical,
      t.isVerified ? "Verified" : "Unverified",
      t.subscription?.planName ?? "Free Trial",
      t.subscription?.status ?? "trial",
      String(t.counts.invoices),
      String(t.counts.clients),
      new Date(t.createdAt).toISOString().slice(0, 10),
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tenants-export-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    showToast({
      variant: "success",
      title: "Tenants CSV exported",
      description: `Exported ${filteredTenants.length} tenant record(s).`,
    });
  };

  const allVisibleSelected =
    filteredTenants.length > 0 && filteredTenants.every((t) => selectedIds.has(t.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredTenants.map((t) => t.id)));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto space-y-6">
      {/* ═══════ Page Header + Action Buttons ═══════ */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Tenants Directory
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Verify business profiles, inspect usage stats, and manage subscription plans.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasFilters && (
            <button
              onClick={clearFilters}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
            </button>
          )}
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] hover:opacity-95 text-white text-xs font-bold shadow-md shadow-indigo-500/20 transition-all active:scale-[0.98] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV ({filteredTenants.length})
          </button>
        </div>
      </div>

      {/* ═══════ Interactive KPI Filter Cards ═══════ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          {
            id: "all" as const,
            label: "Total Tenants",
            value: stats.total,
            icon: Building2,
            activeRing: "ring-2 ring-indigo-500 border-indigo-300",
            iconCls: "bg-indigo-50 text-indigo-600",
          },
          {
            id: "verified" as const,
            label: "Verified",
            value: stats.verified,
            icon: ShieldCheck,
            activeRing: "ring-2 ring-emerald-500 border-emerald-300",
            iconCls: "bg-emerald-50 text-emerald-600",
          },
          {
            id: "unverified" as const,
            label: "Pending Review",
            value: stats.unverified,
            icon: ShieldAlert,
            activeRing: "ring-2 ring-amber-500 border-amber-300",
            iconCls: "bg-amber-50 text-amber-600",
          },
          {
            id: "subscribed" as const,
            label: "Paid Plans",
            value: stats.subscribed,
            icon: CreditCard,
            activeRing: "ring-2 ring-violet-500 border-violet-300",
            iconCls: "bg-violet-50 text-violet-600",
          },
        ].map((card) => {
          const Icon = card.icon;
          const active = statusFilter === card.id;
          return (
            <button
              key={card.id}
              onClick={() => setStatusFilter(card.id)}
              className={`text-left bg-white rounded-2xl p-4 border shadow-xs hover:shadow-md transition-all cursor-pointer flex items-center justify-between gap-3 ${
                active ? card.activeRing : "border-slate-200/80 hover:border-slate-300"
              }`}
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {card.label}
                </p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                  {card.value}
                </p>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.iconCls}`}>
                <Icon className="w-5 h-5" />
              </div>
            </button>
          );
        })}
      </div>

      {/* ═══════ Filter & Search Toolbar ═══════ */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          {/* Search */}
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search business, owner, phone, email, or GSTIN..."
              className="w-full h-10 pl-10 pr-9 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Vertical Select */}
            <div className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={verticalFilter}
                onChange={(e) => setVerticalFilter(e.target.value)}
                className="bg-transparent font-semibold text-slate-700 focus:outline-none capitalize cursor-pointer"
              >
                <option value="all">All Verticals</option>
                {verticals.map((v) => (
                  <option key={v} value={v}>
                    {v.replace(/[-_]/g, " ")}
                  </option>
                ))}
              </select>
            </div>

            {/* Plan Select */}
            <select
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value)}
              className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="all">All Plans</option>
              <option value="free">Free Trial</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            {/* Sort Select */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "newest" | "invoices" | "name")}
              className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="newest">Sort: Newest</option>
              <option value="invoices">Sort: Most Invoices</option>
              <option value="name">Sort: Name A–Z</option>
            </select>
          </div>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.size > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-indigo-50 border border-indigo-200/80">
            <span className="text-xs font-bold text-indigo-900">
              {selectedIds.size} tenant{selectedIds.size > 1 ? "s" : ""} selected
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleBulkVerify(true)}
                disabled={bulkLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-all disabled:opacity-60 cursor-pointer"
              >
                {bulkLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                Verify Selected
              </button>
              <button
                onClick={() => handleBulkVerify(false)}
                disabled={bulkLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all disabled:opacity-60 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" /> Unverify Selected
              </button>
              <button
                onClick={() => setSelectedIds(new Set())}
                className="text-xs font-semibold text-indigo-700 hover:underline px-2 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ═══════ Tenants Table ═══════ */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 pl-5 pr-2 w-10">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAll}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    aria-label="Select all tenants"
                  />
                </th>
                <th className="py-3.5 px-4">Business Details</th>
                <th className="py-3.5 px-4">Owner</th>
                <th className="py-3.5 px-4">Vertical &amp; Usage</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Subscription Details</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredTenants.map((tenant) => {
                const selected = selectedIds.has(tenant.id);
                const initials = tenant.businessName
                  .split(" ")
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((w) => w[0]?.toUpperCase())
                  .join("");

                return (
                  <tr
                    key={tenant.id}
                    className={`transition-colors ${
                      selected ? "bg-indigo-50/50" : "hover:bg-slate-50/80"
                    }`}
                  >
                    <td className="py-4 pl-5 pr-2">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleSelectOne(tenant.id)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        aria-label={`Select ${tenant.businessName}`}
                      />
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/15 to-violet-500/15 border border-indigo-200/60 text-indigo-700 font-extrabold text-xs flex items-center justify-center shrink-0">
                          {initials || "B"}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">{tenant.businessName}</div>
                          <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5 font-mono">
                            <span>{tenant.gstin || "No GSTIN"}</span>
                            {tenant.gstin && (
                              <button
                                onClick={() => copyText(tenant.gstin!, "GSTIN")}
                                className="text-slate-300 hover:text-indigo-600 transition-colors cursor-pointer"
                                title="Copy GSTIN"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="font-semibold text-slate-800">{tenant.owner.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {tenant.owner.email || "No email"}
                      </div>
                      {tenant.owner.phone && (
                        <div className="text-[11px] text-slate-400 font-mono">
                          {tenant.owner.phone}
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200/70 capitalize">
                        {tenant.vertical.replace(/[-_]/g, " ")}
                      </span>
                      <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                        {tenant.counts.invoices} inv · {tenant.counts.clients} parties · {tenant.counts.members ?? 1} users
                      </div>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      {tenant.isVerified ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/70">
                          <XCircle className="w-3.5 h-3.5" /> Pending
                        </span>
                      )}
                      <div className="text-[10.5px] text-slate-400 mt-1">
                        Joined {new Date(tenant.createdAt).toLocaleDateString("en-IN")}
                      </div>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-violet-50 text-violet-700 border border-violet-200/70">
                          {tenant.subscription?.planName || "Free Trial"}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                            tenant.subscription?.status === "active"
                              ? "bg-emerald-50 text-emerald-700"
                              : tenant.subscription?.status === "trialing"
                              ? "bg-amber-50 text-amber-700"
                              : tenant.subscription?.status === "past_due" ||
                                tenant.subscription?.status === "cancelled"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {tenant.subscription?.status || "free"}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                        {tenant.subscription?.priceMonthly
                          ? `₹${tenant.subscription.priceMonthly}/mo`
                          : "₹0 (1-mo Free)"}
                        {tenant.subscription?.currentPeriodEnd
                          ? ` · Ends ${new Date(tenant.subscription.currentPeriodEnd).toLocaleDateString("en-IN")}`
                          : ""}
                      </div>
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => handleQuickVerify(tenant, !tenant.isVerified)}
                          disabled={togglingId === tenant.id}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer disabled:opacity-60 ${
                            tenant.isVerified
                              ? "border-slate-200 text-slate-600 hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200"
                              : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          }`}
                        >
                          {togglingId === tenant.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : tenant.isVerified ? (
                            "Revoke"
                          ) : (
                            <>
                              <ShieldCheck className="w-3.5 h-3.5" /> Verify
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => {
                            openDrawer(tenant);
                            setDrawerTab("services");
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition-all cursor-pointer"
                          title="Manage Subscription & Per-User Services"
                        >
                          <CreditCard className="w-3.5 h-3.5" /> Plan
                        </button>
                        <button
                          onClick={() => openDrawer(tenant)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold transition-all shadow-xs cursor-pointer"
                        >
                          Manage
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredTenants.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                      <Building2 className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-bold text-slate-800">No matching tenants found</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Try adjusting your search query or clearing active filters.
                    </p>
                    {hasFilters && (
                      <button
                        onClick={clearFilters}
                        className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-indigo-600 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ═══════ Slide-Over Tenant Management Drawer ═══════ */}
      <SharedDrawer open={Boolean(activeTenant)} onClose={() => setActiveTenantId(null)} wide>
        {activeTenant && (
          <>
            {/* Drawer Header */}
            <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between gap-4 bg-slate-50/70">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-indigo-600 mb-1">
                  <Building2 className="w-3 h-3" /> Tenant Management
                </span>
                <h3 className="text-lg font-extrabold text-slate-900 truncate">
                  {activeTenant.businessName}
                </h3>
                <button
                  onClick={() => copyText(activeTenant.id, "Tenant ID")}
                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-mono text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer"
                >
                  ID: {activeTenant.id.slice(0, 14)}… <Copy className="w-3 h-3" />
                </button>
              </div>
              <button
                onClick={() => setActiveTenantId(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-200/60 transition-colors cursor-pointer"
                aria-label="Close drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 pt-3 pb-2 border-b border-slate-100 bg-white">
              <GlideTabs
                activeId={drawerTab}
                onChange={setDrawerTab}
                tabs={[
                  { id: "overview", label: "Plan & Profile" },
                  { id: "services", label: "Custom Access", badge: draftRestrictedServices.length || undefined },
                  { id: "telemetry", label: "IP, Device & Payments", badge: telemetryLogs.length || undefined },
                ]}
              />
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {drawerTab === "services" ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-indigo-200/70 bg-indigo-50/40 p-4 text-xs text-slate-600">
                    Override service access and invoice quotas specifically for{" "}
                    <strong>{activeTenant.businessName}</strong>. Leave quota fields blank to inherit
                    from the assigned plan.
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div>
                      <label className="block text-[10.5px] font-bold text-slate-600 mb-1">
                        Inv / Month
                      </label>
                      <input
                        type="number"
                        min="0"
                        placeholder="Plan default"
                        value={draftCustomMonthLimit}
                        onChange={(e) => setDraftCustomMonthLimit(e.target.value)}
                        className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10.5px] font-bold text-slate-600 mb-1">
                        Inv / Year
                      </label>
                      <input
                        type="number"
                        min="0"
                        placeholder="Plan default"
                        value={draftCustomYearLimit}
                        onChange={(e) => setDraftCustomYearLimit(e.target.value)}
                        className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10.5px] font-bold text-slate-600 mb-1">
                        Max Users
                      </label>
                      <input
                        type="number"
                        min="0"
                        placeholder="Plan default"
                        value={draftCustomMaxUsers}
                        onChange={(e) => setDraftCustomMaxUsers(e.target.value)}
                        className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10.5px] font-bold text-slate-600 mb-1">
                        Max UPI/Pay
                      </label>
                      <input
                        type="number"
                        min="0"
                        placeholder="Plan default"
                        value={draftCustomMaxUpi}
                        onChange={(e) => setDraftCustomMaxUpi(e.target.value)}
                        className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-bold text-slate-600 mb-1">
                      Business Industry / Vertical (Admin Override)
                    </label>
                    <select
                      value={draftVertical}
                      onChange={(e) => setDraftVertical(e.target.value)}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="restaurant">Restaurant / F&amp;B (POS)</option>
                      <option value="retail">Retail / Shop</option>
                      <option value="wholesale">Wholesale</option>
                      <option value="healthcare">Healthcare / Pharmacy</option>
                      <option value="freelance">Freelance / Services</option>
                      <option value="school">School / Education</option>
                      <option value="logistics">Logistics / Transport</option>
                      <option value="tech">Technology</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    {getServicesForVertical(draftVertical).map((srv) => {
                      const isAllow = draftCustomServices.includes(srv.key);
                      const isRestrict = draftRestrictedServices.includes(srv.key);
                      const mode = isRestrict ? "restrict" : isAllow ? "allow" : "default";
                      return (
                        <div
                          key={srv.key}
                          className="p-3 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900">{srv.label}</div>
                            <div className="text-[11px] text-slate-500">{srv.description}</div>
                          </div>
                          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 shrink-0">
                            {(
                              [
                                { id: "default", label: "Plan" },
                                { id: "allow", label: "Active" },
                                { id: "restrict", label: "Restrict" },
                              ] as const
                            ).map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setServiceOverride(srv.key, opt.id)}
                                className={`px-2.5 py-1 rounded-md text-[10.5px] font-bold transition cursor-pointer ${
                                  mode === opt.id
                                    ? opt.id === "restrict"
                                      ? "bg-rose-600 text-white"
                                      : opt.id === "allow"
                                      ? "bg-emerald-600 text-white"
                                      : "bg-slate-900 text-white"
                                    : "text-slate-600 hover:text-slate-900"
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <ProgressButton
                    loading={savingDrawer}
                    onClick={handleSaveSubscription}
                    idleLabel="Save Custom Service Permissions"
                    loadingLabel="Updating Permissions..."
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white text-sm font-bold shadow-md"
                  />
                </div>
              ) : drawerTab === "telemetry" ? (
                <SkeletonHandoff
                  loading={telemetryLoading}
                  skeleton={
                    <div className="space-y-3">
                      {[1, 2, 3, 4].map((n) => (
                        <div key={n} className="h-16 rounded-2xl bg-slate-100" />
                      ))}
                    </div>
                  }
                >
                  <div className="space-y-5">
                    <div>
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2.5 flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-indigo-600" /> Device, IP &amp; Location Activity
                      </h4>
                      {telemetryLogs.length === 0 ? (
                        <div className="p-6 rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
                          No login or payment telemetry recorded for this tenant yet.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {telemetryLogs.map((log) => (
                            <div
                              key={log.id}
                              className="p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700 text-[10px] font-extrabold uppercase">
                                  {log.eventType}
                                </span>
                                {typeof log.amount === "number" && (
                                  <span className="text-xs font-extrabold text-emerald-700">
                                    ₹{log.amount.toLocaleString("en-IN")}
                                  </span>
                                )}
                                <span className="text-[10.5px] text-slate-400">
                                  {new Date(log.createdAt).toLocaleString("en-IN")}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                                <span className="inline-flex items-center gap-1">
                                  <Globe className="w-3 h-3 text-slate-400" /> {log.ipAddress || "Unknown IP"}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Monitor className="w-3 h-3 text-slate-400" /> {log.deviceName || "Unknown Device"}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="w-3 h-3 text-slate-400" /> {log.location || "Unknown"}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2.5 flex items-center gap-1.5">
                        <CreditCard className="w-3.5 h-3.5 text-emerald-600" /> Recorded Payments ({tenantPayments.length})
                      </h4>
                      {tenantPayments.length === 0 ? (
                        <div className="p-4 rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
                          No invoice payments recorded yet.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {tenantPayments.map((pay) => (
                            <div
                              key={pay.id}
                              className="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between text-xs"
                            >
                              <div>
                                <div className="font-bold text-slate-900 uppercase">{pay.mode}</div>
                                <div className="text-[10.5px] text-slate-400">
                                  {new Date(pay.paidAt).toLocaleString("en-IN")}
                                </div>
                              </div>
                              <div className="font-extrabold text-emerald-700">
                                ₹{pay.amount.toLocaleString("en-IN")}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </SkeletonHandoff>
              ) : (
                <>
              {/* Usage Metrics Grid */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "Invoices", val: activeTenant.counts.invoices, icon: FileText },
                  { label: "Parties", val: activeTenant.counts.clients, icon: Users },
                  { label: "Inventory Items", val: activeTenant.counts.items, icon: Package },
                  { label: "Branches", val: activeTenant.counts.branches, icon: GitBranch },
                ].map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <div
                      key={stat.label}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center gap-3"
                    >
                      <Icon className="w-4 h-4 text-indigo-600 shrink-0" />
                      <div>
                        <RollingNumber
                          value={stat.val}
                          className="text-lg font-extrabold text-slate-900 leading-none"
                        />
                        <div className="text-[11px] text-slate-500 mt-1">{stat.label}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Verification Control Box */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Verification Status
                  </span>
                  {activeTenant.isVerified ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                      <ShieldAlert className="w-3.5 h-3.5" /> Pending
                    </span>
                  )}
                </div>
                <button
                  onClick={() => handleQuickVerify(activeTenant, !activeTenant.isVerified)}
                  disabled={togglingId === activeTenant.id}
                  className={`w-full py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 ${
                    activeTenant.isVerified
                      ? "bg-slate-100 hover:bg-amber-50 text-slate-700 hover:text-amber-800 border border-slate-200"
                      : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20"
                  }`}
                >
                  {togglingId === activeTenant.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : activeTenant.isVerified ? (
                    <>
                      <XCircle className="w-4 h-4" /> Revoke Verification
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" /> Approve & Verify Tenant
                    </>
                  )}
                </button>
              </div>

              {/* Owner & Tax Profile Info */}
              <div className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 space-y-2.5 text-xs">
                <div className="font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Business & Owner Profile
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Owner</span>
                  <span className="font-semibold text-slate-900">{activeTenant.owner.name}</span>
                </div>
                {activeTenant.owner.phone && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 inline-flex items-center gap-1">
                      <Phone className="w-3 h-3" /> Phone
                    </span>
                    <button
                      onClick={() => copyText(activeTenant.owner.phone!, "Phone")}
                      className="font-semibold text-slate-900 hover:text-indigo-600 inline-flex items-center gap-1 cursor-pointer"
                    >
                      {activeTenant.owner.phone} <Copy className="w-3 h-3 text-slate-400" />
                    </button>
                  </div>
                )}
                {activeTenant.owner.email && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 inline-flex items-center gap-1">
                      <Mail className="w-3 h-3" /> Email
                    </span>
                    <button
                      onClick={() => copyText(activeTenant.owner.email!, "Email")}
                      className="font-semibold text-slate-900 hover:text-indigo-600 inline-flex items-center gap-1 cursor-pointer truncate max-w-[200px]"
                    >
                      {activeTenant.owner.email}
                    </button>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">GSTIN</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {activeTenant.gstin || "Not provided"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">PAN</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {activeTenant.pan || "Not provided"}
                  </span>
                </div>
                {activeTenant.address && (
                  <div className="flex items-start justify-between gap-2 pt-1">
                    <span className="text-slate-500 inline-flex items-center gap-1 shrink-0">
                      <MapPin className="w-3 h-3" /> Address
                    </span>
                    <span className="font-medium text-slate-700 text-right">
                      {activeTenant.address}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                  <span className="text-slate-500 inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Joined
                  </span>
                  <span className="font-semibold text-slate-900">
                    {new Date(activeTenant.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </div>

              {/* Subscription Assignment Form */}
              <div className="p-4 rounded-2xl border border-indigo-200/70 bg-indigo-50/30 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-800">
                    <CreditCard className="w-4 h-4" /> Subscription Assignment
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showAllCategoryPlans}
                      onChange={(e) => setShowAllCategoryPlans(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600"
                    />
                    Show all categories
                  </label>
                </div>

                {/* Current Active Plan Summary */}
                <div className="p-3 rounded-xl bg-white border border-indigo-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Current Active Plan
                    </div>
                    <div className="font-extrabold text-slate-900 mt-0.5 flex items-center gap-2">
                      <span>{activeTenant.subscription?.planName || "Free Trial (1 Month)"}</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-extrabold uppercase">
                        {activeTenant.subscription?.status || "free"}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-indigo-700">
                      {activeTenant.subscription?.priceMonthly
                        ? `₹${activeTenant.subscription.priceMonthly}/mo`
                        : "₹0/mo"}
                    </div>
                    <div className="text-[10.5px] text-slate-500">
                      {activeTenant.subscription?.currentPeriodEnd
                        ? `Ends ${new Date(activeTenant.subscription.currentPeriodEnd).toLocaleDateString("en-IN")}`
                        : "No expiry set"}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Assigned Plan ({draftVertical.replace(/[-_]/g, " ")})
                  </label>
                  <select
                    value={draftPlanId}
                    onChange={(e) => setDraftPlanId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">Free Trial (No Subscription)</option>
                    {plans
                      .filter(
                        (p) =>
                          showAllCategoryPlans ||
                          p.id === draftPlanId ||
                          planMatchesCategory(p.businessCategory, draftVertical)
                      )
                      .map((p) => {
                        const isActive = activeTenant.subscription?.planId === p.id;
                        return (
                          <option key={p.id} value={p.id}>
                            {p.name} — ₹{p.priceMonthly}/mo
                            {isActive ? " (Current Active)" : ""}
                            {!p.active ? " (Archived)" : ""}
                          </option>
                        );
                      })}
                  </select>
                </div>

                {draftPlanId && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Subscription Status
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {["active", "trialing", "past_due", "cancelled"].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setDraftSubStatus(st)}
                            className={`py-2 px-3 rounded-xl text-xs font-semibold capitalize border transition-all cursor-pointer ${
                              draftSubStatus === st
                                ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                                : "bg-white text-slate-600 border-slate-200 hover:border-indigo-300"
                            }`}
                          >
                            {st.replace("_", " ")}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Renewal Window
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                          { label: "30d (1 Mo)", days: 30 },
                          { label: "90d (3 Mo)", days: 90 },
                          { label: "180d (6 Mo)", days: 180 },
                          { label: "365d (1 Yr)", days: 365 },
                        ].map((opt) => (
                          <button
                            key={opt.days}
                            type="button"
                            onClick={() => setDraftPeriodDays(opt.days)}
                            className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                              draftPeriodDays === opt.days
                                ? "bg-slate-900 text-white border-slate-900"
                                : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer">
                      <span className="text-xs font-medium text-slate-700">
                        Cancel at end of billing period
                      </span>
                      <input
                        type="checkbox"
                        checked={draftCancelEnd}
                        onChange={(e) => setDraftCancelEnd(e.target.checked)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                    </label>
                  </>
                )}

                <ProgressButton
                  onClick={handleSaveSubscription}
                  loading={savingDrawer}
                  idleLabel="Save Subscription Changes"
                  loadingLabel="Saving..."
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] hover:opacity-95 text-white text-sm font-bold shadow-md shadow-indigo-500/25"
                />
              </div>

              {/* Subscription History */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Subscription History
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {subscriptionHistory.length} events
                  </span>
                </div>
                {telemetryLoading ? (
                  <div className="text-xs text-slate-400 py-3">Loading history...</div>
                ) : subscriptionHistory.length === 0 ? (
                  <div className="text-xs text-slate-400 py-3">
                    No subscription changes or upgrade requests recorded yet.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {subscriptionHistory.map((ev) => {
                        let meta: Record<string, unknown> = {};
                        try {
                          meta = ev.metadata ? JSON.parse(ev.metadata) : {};
                        } catch {
                          meta = {};
                        }
                        const planLabel = String(meta.planName || "Plan Update");
                        const actionLabel = String(meta.action || "subscription").replace(/_/g, " ");
                        const couponLabel = meta.appliedCoupon ? ` · Coupon: ${String(meta.appliedCoupon)}` : "";
                        return (
                          <div key={ev.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                            <div>
                              <div className="font-bold text-slate-900">
                                {planLabel}{" "}
                                <span className="text-[10.5px] font-semibold text-indigo-600 capitalize">
                                  ({actionLabel})
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {ev.amount != null ? `₹${ev.amount}` : "₹0"}
                                {meta.billingCycle ? ` · ${String(meta.billingCycle)}` : ""}
                                {meta.status ? ` · ${String(meta.status).toUpperCase()}` : ""}
                                {couponLabel}
                              </div>
                            </div>
                            <span className="text-[10.5px] text-slate-400 shrink-0">
                              {new Date(ev.createdAt).toLocaleString("en-IN")}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
              </>
              )}
            </div>
          </>
        )}
      </SharedDrawer>
    </div>
  );
}
