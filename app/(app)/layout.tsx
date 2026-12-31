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
} from "lucide-react";
import { CommandPalette } from "@/components/CommandPalette";
import dynamic from "next/dynamic";

const GlobalBarcodeScanner = dynamic(
  () => import("@/components/BarcodeScannerModal").then((mod) => mod.GlobalBarcodeScanner),
  { ssr: false }
);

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

  useEffect(() => {
    async function fetchHeaderData() {
      try {
        const [profileRes, sessionRes] = await Promise.all([
          fetch("/api/business-profiles"),
          fetch("/api/auth/session"),
        ]);

        if (profileRes.ok) {
          const text = await profileRes.text();
          if (text) {
            const data = JSON.parse(text);
            if (data.profiles && data.profiles.length > 0) {
              setBusinessName(data.profiles[0].businessName || "My Business");
              setGstin(data.profiles[0].gstin || "");
              setVertical(data.profiles[0].vertical || "other");
            }
          }
        }

        if (sessionRes.ok) {
          const sData = await sessionRes.json();
          if (sData?.user?.systemRole === "SUPER_ADMIN") {
            setIsSuperAdmin(true);
          }
        }
      } catch (err) {
        console.error("Failed to load header data", err);
      }
    }
    fetchHeaderData();
  }, []);

  const isRealEstate = vertical === "realestate";

  const navItems = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    ...(isRealEstate ? [{ name: "Properties", href: "/properties", icon: Building2 }] : []),
    { name: isRealEstate ? "Leads & Customers" : "Parties & Ledger", href: "/parties", icon: Users },
    { name: "Inventory", href: "/inventory", icon: Package },
    { name: "Invoices", href: "/invoices", icon: Receipt },
    { name: "Expenses", href: "/expenses", icon: Wallet },
    ...(isRealEstate
      ? [
          { name: "Transactions", href: "/transactions", icon: Wallet },
          { name: "Commissions", href: "/commissions", icon: FilePieChart },
        ]
      : []),
    { name: "Reports", href: "/reports", icon: FilePieChart },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  const openSearch = () => {
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }));
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }));
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  };

  return (
    <div
      className="min-h-screen flex flex-col bg-[#f4f6fb] print:bg-white"
      style={{ fontFamily: "var(--font-open-sans), 'Open Sans', sans-serif" }}
    >
      {/* ═══════ Sticky Glass Header ═══════ */}
      <header className="sticky top-0 z-40 print:hidden bg-white/90 backdrop-blur-xl border-b border-slate-200/80 shadow-[0_2px_16px_rgba(15,23,42,0.04)]">
        <div className="max-w-[1320px] mx-auto px-3 sm:px-6">
          <div className="flex items-center justify-between h-[66px] gap-3">
            {/* Brand + Active Business Pill */}
            <div className="flex items-center gap-4 min-w-0">
              <Link href="/dashboard" className="flex items-center gap-2.5 shrink-0 group">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#6730e3] via-indigo-600 to-[#2563eb] flex items-center justify-center shadow-lg shadow-indigo-500/25 ring-1 ring-white/25 transition-transform group-hover:scale-105">
                  <Receipt className="w-[18px] h-[18px] text-white" />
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
                    <span className="text-slate-500">Business Suite</span>
                  </span>
                </div>
              </Link>

              {/* Active Business Pill */}
              <div className="hidden lg:flex items-center gap-2 pl-4 border-l border-slate-200 text-xs min-w-0">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200/80">
                  <Building2 className="w-3.5 h-3.5 text-[#6730e3] shrink-0" />
                  <span className="font-bold text-slate-900 truncate max-w-[160px]">
                    {businessName}
                  </span>
                  {gstin !== "N/A" && gstin !== "" && gstin !== "..." && (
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
                </button>
                {notifOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setNotifOpen(false)}
                    />
                    <div className="absolute right-0 mt-2 w-72 z-50 rounded-2xl bg-white border border-slate-200 shadow-xl p-4">
                      <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                        Notifications
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        You&apos;re all caught up. No new notifications right now.
                      </p>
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
                href="/invoices/new?clear=true"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 sm:px-4 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] hover:from-[#5a25d1] hover:to-[#1d4ed8] text-white text-xs font-bold shadow-lg shadow-indigo-500/25 transition-all active:scale-[0.98]"
                style={{ fontFamily: "var(--font-montserrat), sans-serif" }}
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">New Invoice</span>
              </Link>
            </div>
          </div>
        </div>

        {/* ═══════ Navigation Bar ═══════ */}
        <div className="border-t border-slate-100 bg-slate-50/70">
          <div className="max-w-[1320px] mx-auto px-3 sm:px-6">
            <nav className="flex items-center gap-1 py-2 overflow-x-auto no-scrollbar">
              {navItems.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(item.href));
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs whitespace-nowrap transition-all border ${
                      isActive
                        ? "bg-white text-[#6730e3] font-bold border-indigo-200/80 shadow-xs ring-1 ring-indigo-500/10"
                        : "bg-transparent text-slate-600 hover:text-slate-900 hover:bg-white/80 font-medium border-transparent"
                    }`}
                    style={{ fontFamily: "var(--font-montserrat), sans-serif" }}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive ? "text-[#6730e3]" : "text-slate-400"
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
      <main className="flex-1 w-full max-w-[1320px] mx-auto px-3 py-5 sm:px-6 sm:py-6 print:p-0 print:m-0">
        {children}
      </main>

      <CommandPalette />
      <GlobalBarcodeScanner />
    </div>
  );
}
