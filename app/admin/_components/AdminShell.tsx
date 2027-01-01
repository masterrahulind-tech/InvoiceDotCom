"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  CreditCard,
  ArrowUpRight,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  RefreshCw,
  Receipt,
  ChevronRight,
  Zap,
  Bell,
  UtensilsCrossed,
  Eye,
  EyeOff,
  Users,
} from "lucide-react";
import { AdminLogoutButton } from "./AdminLogoutButton";
import { AdminToastProvider } from "./AdminToast";

interface AdminShellProps {
  adminUser: {
    name: string;
    email: string | null;
    phone: string | null;
  };
  counts: {
    tenants: number;
    unverifiedTenants: number;
    plans: number;
  };
  children: React.ReactNode;
}

const ROUTE_META: Record<string, { title: string; subtitle: string; breadcrumb: string }> = {
  "/admin": {
    title: "Platform Command Center",
    subtitle: "Live metrics, revenue intelligence, and tenant operations",
    breadcrumb: "Overview",
  },
  "/admin/tenants": {
    title: "Tenants & Users",
    subtitle: "Verify businesses, inspect activity, and assign subscription tiers",
    breadcrumb: "Tenants",
  },
  "/admin/plans": {
    title: "Subscription Plans",
    subtitle: "Configure pricing tiers, billing cycles, and plan entitlements",
    breadcrumb: "Subscriptions",
  },
  "/admin/pos-sales": {
    title: "POS Sales & Outlets",
    subtitle: "Full platform control over restaurant POS revenue, subscriptions & live orders",
    breadcrumb: "POS Sales",
  },
  "/admin/notifications": {
    title: "Notifications & Updates",
    subtitle: "Broadcast POS feature updates, alerts, and offers to tenants",
    breadcrumb: "Notifications",
  },
  "/admin/operations": {
    title: "Operations & Coupons",
    subtitle: "Category change requests, audit feed, renewal alerts & promo coupons",
    breadcrumb: "Operations",
  },
  "/admin/visitors": {
    title: "Visitors & Leads",
    subtitle: "Track live visitor IPs, devices, locations, and outreach leads",
    breadcrumb: "Visitors & Leads",
  },
};

export function AdminShell({ adminUser, counts, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [sidebarHidden, setSidebarHidden] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("idc_admin_sidebar_hidden") === "1";
  });
  const [refreshing, setRefreshing] = useState(false);

  const toggleHideSidebar = () => {
    setSidebarHidden((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem("idc_admin_sidebar_hidden", next ? "1" : "0");
      }
      return next;
    });
  };

  const meta =
    ROUTE_META[pathname] ??
    (pathname.startsWith("/admin/tenants")
      ? ROUTE_META["/admin/tenants"]
      : pathname.startsWith("/admin/plans")
      ? ROUTE_META["/admin/plans"]
      : pathname.startsWith("/admin/pos-sales")
      ? ROUTE_META["/admin/pos-sales"]
      : pathname.startsWith("/admin/notifications")
      ? ROUTE_META["/admin/notifications"]
      : pathname.startsWith("/admin/operations")
      ? ROUTE_META["/admin/operations"]
      : pathname.startsWith("/admin/visitors")
      ? ROUTE_META["/admin/visitors"]
      : ROUTE_META["/admin"]);

  const initials = (adminUser.name || "SA")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  const handleRefresh = () => {
    setRefreshing(true);
    router.refresh();
    setTimeout(() => setRefreshing(false), 600);
  };

  interface NavItem {
    name: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    exact?: boolean;
    badge?: string;
    badgeTone?: "amber" | "indigo";
  }

  const navGroups: { label: string; items: NavItem[] }[] = [
    {
      label: "Core",
      items: [
        {
          name: "Overview",
          href: "/admin",
          icon: LayoutDashboard,
          exact: true,
        },
      ],
    },
    {
      label: "Operations",
      items: [
        {
          name: "Tenants & Users",
          href: "/admin/tenants",
          icon: Building2,
          badge: counts.unverifiedTenants > 0 ? `${counts.unverifiedTenants}` : undefined,
          badgeTone: "amber",
        },
        {
          name: "Subscriptions",
          href: "/admin/plans",
          icon: CreditCard,
          badge: counts.plans > 0 ? `${counts.plans}` : undefined,
          badgeTone: "indigo",
        },
        {
          name: "POS Sales",
          href: "/admin/pos-sales",
          icon: UtensilsCrossed,
        },
        {
          name: "Notifications",
          href: "/admin/notifications",
          icon: Bell,
        },
        {
          name: "Operations & Coupons",
          href: "/admin/operations",
          icon: Zap,
        },
        {
          name: "Visitors & Leads",
          href: "/admin/visitors",
          icon: Users,
        },
      ],
    },
  ];

  const isNavActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");

  const renderSidebarContent = (isMobile = false) => {
    const isSlim = collapsed && !isMobile;

    return (
      <div className="flex flex-col h-full">
        {/* Brand Header */}
        <div
          className={`flex items-center justify-between px-4 h-[70px] border-b border-white/[0.07] shrink-0 ${
            isSlim ? "px-2 justify-center" : ""
          }`}
        >
          <Link
            href="/admin"
            onClick={() => isMobile && setMobileOpen(false)}
            className="flex items-center gap-2.5 min-w-0 group"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/favicon.png"
              alt="InvoiceDotCom"
              className="w-8 h-8 object-contain shrink-0"
            />
            {!isSlim && (
              <div className="min-w-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/invoicedotcom-logo.png"
                  alt="InvoiceDotCom"
                  className="h-7 w-auto object-contain brightness-0 invert"
                />
                <div className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-300/90">
                  <ShieldCheck className="w-3 h-3" /> Super Admin
                </div>
              </div>
            )}
          </Link>

          {isMobile ? (
            <button
              onClick={() => setMobileOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          ) : null}
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
          {navGroups.map((group) => (
            <div key={group.label}>
              {!isSlim && (
                <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                  {group.label}
                </div>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isNavActive(item.href, item.exact);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => isMobile && setMobileOpen(false)}
                      title={isSlim ? item.name : undefined}
                      className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                        isSlim ? "justify-center px-2" : ""
                      } ${
                        active
                          ? "bg-gradient-to-r from-indigo-500/25 to-violet-500/10 text-white shadow-inner ring-1 ring-indigo-400/25"
                          : "text-slate-400 hover:text-white hover:bg-white/[0.06]"
                      }`}
                    >
                      {active && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-gradient-to-b from-cyan-400 to-indigo-400" />
                      )}
                      <Icon
                        className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                          active ? "text-indigo-300" : "text-slate-400 group-hover:text-slate-200"
                        }`}
                      />
                      {!isSlim && (
                        <>
                          <span className="flex-1 truncate">{item.name}</span>
                          {item.badge && (
                            <span
                              className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold ${
                                item.badgeTone === "amber"
                                  ? "bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/30"
                                  : "bg-indigo-400/20 text-indigo-200 ring-1 ring-indigo-400/30"
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Quick Jump Shortcuts Card */}
          {!isSlim && (
            <div className="mx-1 p-3.5 rounded-2xl bg-gradient-to-br from-indigo-500/15 via-violet-500/10 to-transparent border border-indigo-400/15">
              <div className="flex items-center gap-2 text-xs font-semibold text-indigo-200 mb-1.5">
                <Zap className="w-3.5 h-3.5 text-cyan-300" />
                Quick Action
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed mb-3">
                {counts.unverifiedTenants > 0
                  ? `${counts.unverifiedTenants} tenant${
                      counts.unverifiedTenants > 1 ? "s" : ""
                    } waiting for verification.`
                  : "All registered tenants are currently verified."}
              </p>
              <Link
                href={counts.unverifiedTenants > 0 ? "/admin/tenants?status=unverified" : "/admin/plans"}
                onClick={() => isMobile && setMobileOpen(false)}
                className="flex items-center justify-center gap-1.5 w-full py-2 px-3 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 text-white text-xs font-semibold transition-all"
              >
                {counts.unverifiedTenants > 0 ? "Review Pending" : "Manage Plans"}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </nav>

        {/* Bottom Actions */}
        <div className="p-3 border-t border-white/[0.07] space-y-1.5 shrink-0">
          {!isSlim && (
            <div className="flex items-center gap-2.5 px-2.5 py-2 mb-1 rounded-xl bg-white/[0.04] border border-white/[0.06]">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center text-xs font-bold text-white shrink-0">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-white truncate">{adminUser.name}</div>
                <div className="text-[10px] text-slate-400 truncate">
                  {adminUser.email || adminUser.phone || "Super Admin"}
                </div>
              </div>
            </div>
          )}

          <Link
            href="/dashboard"
            onClick={() => isMobile && setMobileOpen(false)}
            title={isSlim ? "Open App Dashboard" : undefined}
            className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.08] border border-transparent hover:border-white/[0.08] transition-all ${
              isSlim ? "justify-center px-2" : ""
            }`}
          >
            <ArrowUpRight className="w-4 h-4 shrink-0 text-indigo-300 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            {!isSlim && <span>Open User App</span>}
          </Link>

          <AdminLogoutButton collapsed={isSlim} />
        </div>
      </div>
    );
  };

  return (
    <AdminToastProvider>
      <div className="flex h-screen overflow-hidden bg-[#f4f6fb] text-slate-900">
        {/* Desktop Sidebar */}
        {!sidebarHidden && (
          <aside
            className={`hidden md:flex flex-col shrink-0 bg-[#0f1117] border-r border-white/[0.06] transition-[width] duration-200 ease-out relative ${
              collapsed ? "w-[76px]" : "w-[264px]"
            }`}
          >
            {renderSidebarContent(false)}
          </aside>
        )}

        {/* Mobile Slide-Over Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <div
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative z-10 w-[272px] max-w-[85vw] bg-[#0f1117] h-full shadow-2xl border-r border-white/10">
              {renderSidebarContent(true)}
            </aside>
          </div>
        )}

        {/* Right Main Column */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Top Sticky Glass Header */}
          <header className="h-[70px] shrink-0 bg-white/85 backdrop-blur-xl border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 z-30">
            <div className="flex items-center gap-3 min-w-0">
              {/* Mobile menu trigger */}
              <button
                onClick={() => setMobileOpen(true)}
                className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:border-slate-300 transition-all cursor-pointer"
                aria-label="Open navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>

              {/* Desktop collapse trigger */}
              {!sidebarHidden && (
                <button
                  onClick={() => setCollapsed((c) => !c)}
                  className="hidden md:inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50/50 transition-all active:scale-[0.96] cursor-pointer"
                  title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                  aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                >
                  {collapsed ? (
                    <PanelLeftOpen className="w-4 h-4" />
                  ) : (
                    <PanelLeftClose className="w-4 h-4" />
                  )}
                </button>
              )}

              {/* Desktop Full-Width Hide / Show Sidebar */}
              <button
                onClick={toggleHideSidebar}
                className={`hidden md:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-bold transition-all active:scale-[0.96] cursor-pointer ${
                  sidebarHidden
                    ? "border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                    : "border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:border-slate-300"
                }`}
                title={sidebarHidden ? "Show Sidebar" : "Hide Sidebar (Full Width)"}
              >
                {sidebarHidden ? (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span>Show Sidebar</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Hide Sidebar</span>
                  </>
                )}
              </button>

              <div className="min-w-0">
                <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <Link href="/admin" className="hover:text-indigo-600 transition-colors">
                    Admin
                  </Link>
                  <ChevronRight className="w-3 h-3" />
                  <span className="text-slate-600 font-semibold">{meta.breadcrumb}</span>
                </div>
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 truncate leading-tight">
                  {meta.title}
                </h1>
              </div>
            </div>

            {/* Header Button Section */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Live Status Indicator */}
              <div className="hidden lg:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-xs font-semibold mr-1">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                System Live
              </div>

              <button
                onClick={handleRefresh}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50/40 text-xs font-semibold transition-all shadow-xs cursor-pointer"
                title="Refresh live data"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-indigo-600" : ""}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>

              <Link
                href="/admin/tenants"
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-slate-200 bg-white text-slate-700 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50/40 text-xs font-semibold transition-all shadow-xs"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Tenants</span>
                {counts.unverifiedTenants > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold leading-none">
                    {counts.unverifiedTenants}
                  </span>
                )}
              </Link>

              <Link
                href="/admin/plans"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] hover:from-[#5a25d1] hover:to-[#1d4ed8] text-white text-xs font-semibold shadow-md shadow-indigo-500/25 transition-all active:scale-[0.98]"
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span className="hidden xs:inline">Plans</span>
              </Link>
            </div>
          </header>

          {/* Scrollable Page Content */}
          <main className="flex-1 overflow-y-auto">
            {children}
          </main>
        </div>
      </div>
    </AdminToastProvider>
  );
}
