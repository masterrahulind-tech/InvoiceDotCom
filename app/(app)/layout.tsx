"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Receipt,
  Package,
  Users,
  Wallet,
  FilePieChart,
  Settings,
  Plus,
  Building2,
  Bell,
  Search,
  LogOut,
  ShieldCheck,
  Loader2,
  UtensilsCrossed,
  ChefHat,
  BookOpen,
  Gift,
  Star,
  UserCog,
  Calculator,
  Nfc,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { CommandPalette } from "@/components/CommandPalette";
import { getVerticalNav, type VerticalNavItem } from "@/lib/vertical-registry";
import dynamic from "next/dynamic";

const GlobalBarcodeScanner = dynamic(
  () => import("@/components/BarcodeScannerModal").then((mod) => mod.GlobalBarcodeScanner),
  { ssr: false }
);

const ICON_MAP: Record<VerticalNavItem["iconKey"], LucideIcon> = {
  dashboard: LayoutDashboard,
  pos: Calculator,
  tables: UtensilsCrossed,
  kds: ChefHat,
  menu: BookOpen,
  loyalty: Gift,
  reviews: Star,
  nfc: Nfc,
  reports: FilePieChart,
  staff: UserCog,
  properties: Building2,
  parties: Users,
  inventory: Package,
  invoices: Receipt,
  expenses: Wallet,
  transactions: Wallet,
  commissions: FilePieChart,
  settings: Settings,
};

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [businessName, setBusinessName] = useState("Loading...");
  const [gstin, setGstin] = useState("");
  const [vertical, setVertical] = useState("other");
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<
    Array<{
      id: string;
      title: string;
      message: string;
      type: string;
      ctaLabel: string | null;
      ctaUrl: string | null;
      createdAt: string;
      isRead: boolean;
    }>
  >([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    async function fetchHeaderData() {
      try {
        const [dashRes, sessionRes, notifRes] = await Promise.all([
          fetch("/api/dashboard"),
          fetch("/api/auth/session"),
          fetch("/api/notifications", { cache: "no-store" }),
        ]);

        if (dashRes.ok) {
          const data = await dashRes.json();
          if (data?.profile) {
            setBusinessName(data.profile.businessName || "My Business");
            setGstin(data.profile.gstin || "");
            setVertical(data.profile.vertical || "other");
          }
        }

        if (sessionRes.ok) {
          const sData = await sessionRes.json();
          if (sData?.user?.systemRole === "SUPER_ADMIN") {
            setIsSuperAdmin(true);
          }
        }

        if (notifRes.ok) {
          const nData = await notifRes.json();
          setNotifications(nData.notifications || []);
          setUnreadCount(nData.unreadCount || 0);
        }
      } catch (err) {
        console.error("Failed to load header data", err);
      }
    }
    fetchHeaderData();
  }, []);

  const markAllNotificationsRead = async () => {
    const unreadIds = notifications.filter((n) => !n.isRead).map((n) => n.id);
    if (unreadIds.length === 0) return;
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: unreadIds }),
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const navItems = getVerticalNav(vertical);
  const isRestaurant = vertical === "restaurant";
  const isFullBleedPos = pathname.startsWith("/restaurant/pos");

  const openSearch = () => {
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }));
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }));
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  };

  if (isFullBleedPos) {
    return (
      <div
        className="min-h-screen bg-[#f7f6f2] print:bg-white"
        style={{ fontFamily: "var(--font-open-sans), 'Open Sans', sans-serif" }}
      >
        {children}
        <CommandPalette />
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen flex flex-col print:bg-white ${isRestaurant ? "bg-[#f7f6f2]" : "bg-[#f4f6fb]"}`}
      style={{ fontFamily: "var(--font-open-sans), 'Open Sans', sans-serif" }}
    >
      {/* ═══════ Sticky Glass Header ═══════ */}
      <header className="sticky top-0 z-40 print:hidden bg-white/90 backdrop-blur-xl border-b border-slate-200/80 shadow-[0_2px_16px_rgba(15,23,42,0.04)]">
        <div className="max-w-[1380px] mx-auto px-3 sm:px-6">
          <div className="flex items-center justify-between h-[66px] gap-3">
            {/* Brand + Active Business Pill */}
            <div className="flex items-center gap-4 min-w-0">
              <Link href="/dashboard" className="flex items-center gap-2.5 shrink-0 group">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#6730e3] via-indigo-600 to-[#2563eb] flex items-center justify-center shadow-lg shadow-indigo-500/25 ring-1 ring-white/25 transition-transform group-hover:scale-105">
                  {isRestaurant ? (
                    <UtensilsCrossed className="w-[18px] h-[18px] text-white" />
                  ) : (
                    <Receipt className="w-[18px] h-[18px] text-white" />
                  )}
                </div>
                <div className="hidden sm:flex flex-col">
                  <span
                    className="text-[17px] font-extrabold text-slate-900 tracking-tight leading-none"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    Invoice<span className="font-normal text-[#6730e3]">DotCom</span>
                  </span>
                  <span className="mt-1 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap">
                    <span className="px-1.5 py-0.5 rounded bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white font-extrabold leading-none shadow-xs">
                      IDC
                    </span>
                    <span className="text-slate-500">
                      {isRestaurant ? "Restaurant OS" : "Business Suite"}
                    </span>
                  </span>
                </div>
              </Link>

              {/* Active Business Pill */}
              <div className="hidden lg:flex items-center gap-2 pl-4 border-l border-slate-200 text-xs min-w-0">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200/80">
                  <Building2 className="w-3.5 h-3.5 text-[#6730e3] shrink-0" />
                  <span className="font-bold text-slate-900 truncate max-w-[170px]">
                    {businessName}
                  </span>
                  {gstin && gstin !== "N/A" && (
                    <span className="text-[10px] font-mono font-semibold bg-violet-50 text-[#6730e3] px-2 py-0.5 rounded-md border border-violet-200/70">
                      {gstin}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right Action Buttons Section */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={openSearch}
                className="inline-flex items-center gap-2 h-9 px-2.5 sm:px-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-indigo-300 text-slate-500 hover:text-indigo-600 transition-all cursor-pointer shadow-xs"
                title="Search (Ctrl+K)"
              >
                <Search className="w-4 h-4" />
                <span className="hidden md:inline text-xs font-medium text-slate-400">
                  Search...
                </span>
                <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-bold text-slate-400">
                  ⌘K
                </kbd>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((open) => !open)}
                  className="relative inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/40 text-slate-500 hover:text-indigo-600 transition-all cursor-pointer shadow-xs"
                  title="Notifications"
                  aria-expanded={notifOpen}
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center ring-2 ring-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setNotifOpen(false)}
                    />
                    <div className="absolute right-0 mt-2 w-80 sm:w-96 z-50 rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
                      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                          Updates &amp; Alerts
                        </span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={() => void markAllNotificationsRead()}
                            className="text-[11px] font-bold text-[#4f28c9] hover:underline cursor-pointer"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                        {notifications.length === 0 ? (
                          <p className="p-5 text-xs text-slate-500 leading-relaxed text-center">
                            You&apos;re all caught up. No new notifications right now.
                          </p>
                        ) : (
                          notifications.map((n) => (
                            <div
                              key={n.id}
                              className={`p-3.5 space-y-1 ${n.isRead ? "bg-white" : "bg-violet-50/50"}`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`text-[9.5px] font-extrabold uppercase px-1.5 py-0.5 rounded ${
                                    n.type === "WARNING"
                                      ? "bg-amber-100 text-amber-800"
                                      : n.type === "PROMO"
                                      ? "bg-emerald-100 text-emerald-700"
                                      : "bg-indigo-100 text-indigo-700"
                                  }`}
                                >
                                  {n.type}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  {new Date(n.createdAt).toLocaleDateString("en-IN")}
                                </span>
                              </div>
                              <div className="text-xs font-extrabold text-slate-900">{n.title}</div>
                              <p className="text-[11.5px] text-slate-600 leading-snug">{n.message}</p>
                              {n.ctaUrl && n.ctaLabel && (
                                <Link
                                  href={n.ctaUrl}
                                  onClick={() => setNotifOpen(false)}
                                  className="inline-block pt-1 text-[11px] font-bold text-[#4f28c9] hover:underline"
                                >
                                  {n.ctaLabel} →
                                </Link>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {isSuperAdmin && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-slate-900 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-slate-900/15 transition-all active:scale-[0.98]"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="hidden sm:inline">Super Admin</span>
                </Link>
              )}

              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 text-xs font-bold transition-all cursor-pointer disabled:opacity-60"
                style={{ fontFamily: "var(--font-montserrat), sans-serif" }}
              >
                {loggingOut ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <LogOut className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">Logout</span>
              </button>

              <Link
                href={isRestaurant ? "/restaurant/pos" : "/invoices/new?clear=true"}
                className={`inline-flex items-center gap-1.5 h-9 px-3.5 sm:px-4 rounded-xl text-xs font-bold shadow-lg transition-all active:scale-[0.98] ${
                  isRestaurant
                    ? "bg-gradient-to-r from-[#161332] to-[#4f28c9] text-[#f3d893] shadow-[#4f28c9]/20"
                    : "bg-gradient-to-r from-[#6730e3] to-[#2563eb] hover:from-[#5a25d1] hover:to-[#1d4ed8] text-white shadow-indigo-500/25"
                }`}
                style={{ fontFamily: "var(--font-montserrat), sans-serif" }}
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">{isRestaurant ? "Open POS" : "New Invoice"}</span>
              </Link>
            </div>
          </div>
        </div>

        {/* ═══════ Dynamic Vertical Navigation Bar ═══════ */}
        <div className={`border-t ${isRestaurant ? "border-[#ece7dc] bg-[#fbfaf7]" : "border-slate-100 bg-slate-50/70"}`}>
          <div className="max-w-[1380px] mx-auto px-3 sm:px-6">
            <nav className="flex items-center gap-1 py-2 overflow-x-auto no-scrollbar">
              {navItems.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(item.href));
                const Icon = ICON_MAP[item.iconKey];
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs whitespace-nowrap transition-all border ${
                      isActive
                        ? isRestaurant
                          ? "bg-[#100f23] text-[#f3d893] font-bold border-[#100f23] shadow-xs"
                          : "bg-white text-[#6730e3] font-bold border-indigo-200/80 shadow-xs ring-1 ring-indigo-500/10"
                        : isRestaurant
                        ? "bg-transparent text-[#5a5449] hover:text-[#100f23] hover:bg-white font-medium border-transparent"
                        : "bg-transparent text-slate-600 hover:text-slate-900 hover:bg-white/80 font-medium border-transparent"
                    }`}
                    style={{ fontFamily: "var(--font-montserrat), sans-serif" }}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive
                          ? isRestaurant
                            ? "text-[#d4a84b]"
                            : "text-[#6730e3]"
                          : isRestaurant
                          ? "text-[#928b7f]"
                          : "text-slate-400"
                      }`}
                    />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      {/* ═══════ Main Content ═══════ */}
      <main className="flex-1 w-full max-w-[1380px] mx-auto px-3 py-5 sm:px-6 sm:py-6 print:p-0 print:m-0">
        {children}
      </main>

      <CommandPalette />
      {!isRestaurant && <GlobalBarcodeScanner />}
    </div>
  );
}
