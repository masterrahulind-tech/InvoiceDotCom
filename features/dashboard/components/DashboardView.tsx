"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RealtimeLiveFeedCard } from "@/components/RealtimeLiveFeedCard";
import {
  BANNER_THEMES,
  DEFAULT_CODE_BANNER,
  extractImageFromMessage,
  extractThemeFromTitle,
  type BannerThemeId,
} from "@/lib/banner-themes";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Briefcase,
  Building2,
  Car,
  CheckCircle2,
  Clock,
  CreditCard,
  Factory,
  FileSpreadsheet,
  FileText,
  Gem,
  GraduationCap,
  Hammer,
  HeartPulse,
  IndianRupee,
  Landmark,
  LayoutGrid,
  Loader2,
  Monitor,
  Package,
  Palette,
  Plus,
  QrCode,
  Receipt,
  Scissors,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sprout,
  Store,
  TrendingUp,
  Truck,
  Users,
  Utensils,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { DashCard, KpiCard, StatusBadge } from "./DashboardUI";

interface VerticalMeta {
  label: string;
  subtitle: string;
  itemLabel: string;
  partyLabel: string;
  icon: LucideIcon;
  accentFrom: string;
  accentTo: string;
}

const VERTICAL_META: Record<string, VerticalMeta> = {
  retail: { label: "Retail & Kirana", subtitle: "Barcode billing, MRP invoices, live stock sync, and customer credit ledgers.", itemLabel: "Products", partyLabel: "Customers & Suppliers", icon: Store, accentFrom: "#6730e3", accentTo: "#2563eb" },
  wholesale: { label: "Wholesale & Distribution", subtitle: "B2B GST invoices, e-way bills, bulk orders, and party passbooks.", itemLabel: "SKUs & Stock", partyLabel: "Distributors & Buyers", icon: Building2, accentFrom: "#2563eb", accentTo: "#0284c7" },
  printing: { label: "Printing & Graphics", subtitle: "Custom print jobs, client quotations, GST invoices, and payment tracking.", itemLabel: "Print Services & Media", partyLabel: "Clients & Vendors", icon: Palette, accentFrom: "#c026d3", accentTo: "#6730e3" },
  freelance: { label: "Services & Agency", subtitle: "Estimates, recurring client bills, UPI collections, and expense tracking.", itemLabel: "Services", partyLabel: "Clients", icon: Briefcase, accentFrom: "#4f46e5", accentTo: "#2563eb" },
  electronics: { label: "Electronics & Mobile", subtitle: "Serialized billing, HSN GST invoices, stock alerts, and warranty tracking.", itemLabel: "Devices & Parts", partyLabel: "Buyers & Suppliers", icon: Smartphone, accentFrom: "#0891b2", accentTo: "#2563eb" },
  fashion: { label: "Fashion & Apparel", subtitle: "Retail POS invoices, seasonal stock management, and customer dues.", itemLabel: "Apparel & Items", partyLabel: "Customers & Vendors", icon: Shirt, accentFrom: "#db2777", accentTo: "#7c3aed" },
  restaurant: { label: "Food & Restaurant", subtitle: "Fast dining/takeaway billing, thermal receipts, ingredient expenses, and daily sales.", itemLabel: "Menu & Stock Items", partyLabel: "Regulars & Suppliers", icon: Utensils, accentFrom: "#ea580c", accentTo: "#dc2626" },
  healthcare: { label: "Pharmacy & Healthcare", subtitle: "HSN-ready medical bills, supplier purchases, stock monitoring, and GST filing.", itemLabel: "Medicines & Stock", partyLabel: "Patients & Distributors", icon: HeartPulse, accentFrom: "#e11d48", accentTo: "#db2777" },
  realestate: { label: "Real Estate & Property", subtitle: "Manage properties, rent receipts, client leads, GST invoices, and commissions.", itemLabel: "Listings & Units", partyLabel: "Leads & Tenants", icon: Landmark, accentFrom: "#d97706", accentTo: "#ea580c" },
  manufacturing: { label: "Manufacturing", subtitle: "B2B tax invoices, raw material stock, vendor expenses, and GSTR-1 reports.", itemLabel: "Materials & Goods", partyLabel: "Buyers & Vendors", icon: Factory, accentFrom: "#475569", accentTo: "#2563eb" },
  logistics: { label: "Logistics & Transport", subtitle: "Delivery challans, e-way billing, freight invoices, and fleet expense tracking.", itemLabel: "Services & Routes", partyLabel: "Shippers & Vendors", icon: Truck, accentFrom: "#0d9488", accentTo: "#2563eb" },
  automotive: { label: "Automotive & Garage", subtitle: "Parts & service invoices, stock sync, and customer credit tracking.", itemLabel: "Parts & Services", partyLabel: "Customers & Suppliers", icon: Car, accentFrom: "#dc2626", accentTo: "#ea580c" },
  hardware: { label: "Hardware & Construction", subtitle: "Bulk unit GST billing, contractor ledgers, and low-stock monitoring.", itemLabel: "Hardware & Supplies", partyLabel: "Contractors & Vendors", icon: Hammer, accentFrom: "#b45309", accentTo: "#d97706" },
  education: { label: "Education & Coaching", subtitle: "Fee receipts, batch records, operational expenses, and clean reporting.", itemLabel: "Courses & Fees", partyLabel: "Students & Vendors", icon: GraduationCap, accentFrom: "#0284c7", accentTo: "#4f46e5" },
  tech: { label: "IT & Software", subtitle: "SAC-coded tax invoices, client retainers, UPI QR payments, and profit tracking.", itemLabel: "Services & Plans", partyLabel: "Clients & Vendors", icon: Monitor, accentFrom: "#2563eb", accentTo: "#6730e3" },
  jewellery: { label: "Jewellery & Gems", subtitle: "High-value GST invoices, inventory valuation, and customer passbooks.", itemLabel: "Inventory Items", partyLabel: "Customers & Karigars", icon: Gem, accentFrom: "#ca8a04", accentTo: "#ea580c" },
  wellness: { label: "Salon & Wellness", subtitle: "Quick counter bills, thermal receipts, product stock, and expenses.", itemLabel: "Services & Products", partyLabel: "Clients & Suppliers", icon: Scissors, accentFrom: "#e11d48", accentTo: "#7c3aed" },
  ecommerce: { label: "E-Commerce", subtitle: "Order invoicing, stock deduction, dispatch tracking, and net margins.", itemLabel: "Products & SKUs", partyLabel: "Buyers & Suppliers", icon: ShoppingBag, accentFrom: "#059669", accentTo: "#0284c7" },
  agriculture: { label: "Agriculture & Dairy", subtitle: "GST/exempt mixed billing, supplier ledgers, and daily cash flow.", itemLabel: "Produce & Stock", partyLabel: "Buyers & Farmers", icon: Sprout, accentFrom: "#16a34a", accentTo: "#0d9488" },
  other: { label: "Business Suite", subtitle: "Create GST invoices, track inventory, manage party ledgers, and stay filing-ready.", itemLabel: "Items", partyLabel: "Parties", icon: LayoutGrid, accentFrom: "#6730e3", accentTo: "#2563eb" },
};

interface DashboardPayload {
  profile: {
    id: string;
    businessName: string;
    businessType: string;
    vertical: string;
    gstin: string | null;
    stateCode: string | null;
    currency: string | null;
    taxSystem: string | null;
    upiId: string | null;
    isVerified: boolean;
    planName: string;
    branchesCount: number;
  };
  stats: {
    totalInvoices: number;
    totalDocuments: number;
    totalSales: number;
    totalCollected: number;
    totalReceivable: number;
    totalOutputGst: number;
    totalExpenses: number;
    totalInputGst: number;
    netGstPayable: number;
    estimatedProfit: number;
    totalParties: number;
    customersCount: number;
    suppliersCount: number;
    totalItems: number;
    lowStockCount: number;
    totalStockValue: number;
  };
  invoiceStatusCounts: {
    draft: number;
    pending: number;
    partially_paid: number;
    paid: number;
    overdue: number;
  };
  restaurantStats?: {
    totalTables: number;
    occupiedTables: number;
    activeKots: number;
    dineInCount: number;
    takeawayCount: number;
    deliveryCount: number;
    settledOrdersCount: number;
    menuItemsCount: number;
    outOfStockMenuItems: Array<{ id: string; name: string; price: number; foodType: string }>;
  } | null;
  recentInvoices: Array<{
    id: string;
    invoiceNo: string;
    documentType: string;
    status: string;
    totalAmount: number;
    paidAmount: number;
    createdAt: string;
    client: { id: string; name: string; phone: string | null } | null;
  }>;
  lowStockItems: Array<{
    id: string;
    name: string;
    sku: string | null;
    unit: string;
    stockQty: number;
    lowStockThreshold: number;
  }>;
  recentExpenses: Array<{
    id: string;
    category: string;
    amount: number;
    vendorName: string | null;
    date: string;
  }>;
}

const CURRENCY_SYMBOL: Record<string, string> = {
  INR: "₹",
  USD: "$",
  GBP: "£",
  EUR: "€",
  AED: "AED ",
  SGD: "S$",
  AUD: "A$",
  CAD: "C$",
  SAR: "SAR ",
};

function fmtMoney(amount: number, currency: string | null) {
  const code = currency || "INR";
  const sym = CURRENCY_SYMBOL[code] || `${code} `;
  return `${sym}${Number(amount || 0).toLocaleString(code === "INR" ? "en-IN" : "en-US", {
    maximumFractionDigits: 2,
  })}`;
}

export function DashboardView() {
  const router = useRouter();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [campaign, setCampaign] = useState<{
    theme: BannerThemeId;
    badge: string;
    title: string;
    message: string;
    imageUrl?: string | null;
    ctaLabel?: string | null;
    ctaUrl?: string | null;
  } | null>(DEFAULT_CODE_BANNER);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [res, notifRes] = await Promise.all([
          fetch("/api/dashboard", { cache: "no-store" }),
          fetch("/api/notifications", { cache: "no-store" }).catch(() => null),
        ]);
        if (res.status === 401) {
          // User logged in without a BusinessProfile yet -> send to onboarding
          router.replace("/onboarding");
          return;
        }
        if (!res.ok) {
          throw new Error("Could not load your business dashboard.");
        }
        const json = (await res.json()) as DashboardPayload;
        if (active) setData(json);

        if (notifRes && notifRes.ok) {
          const nData = await notifRes.json().catch(() => null);
          const bannerNotif = (
            (nData?.notifications || []) as Array<{
              type: string;
              title: string;
              message: string;
              ctaLabel: string | null;
              ctaUrl: string | null;
            }>
          ).find((n) => n.type === "FESTIVAL" || n.type === "AD");

          if (bannerNotif && active) {
            const { theme, cleanTitle } = extractThemeFromTitle(
              bannerNotif.title,
              bannerNotif.type
            );
            const { imageUrl, cleanMessage } = extractImageFromMessage(bannerNotif.message);
            setCampaign({
              theme,
              badge: bannerNotif.type === "FESTIVAL" ? "Festive Special" : "Featured Ad",
              title: cleanTitle,
              message: cleanMessage,
              imageUrl,
              ctaLabel: bannerNotif.ctaLabel,
              ctaUrl: bannerNotif.ctaUrl,
            });
          }
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load dashboard.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-[420px] flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="w-7 h-7 animate-spin text-[#6730e3]" />
        <p className="text-sm font-semibold">Loading your business workspace...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center space-y-3">
        <AlertTriangle className="w-8 h-8 text-rose-500 mx-auto" />
        <h2 className="text-lg font-extrabold text-slate-900">Dashboard Unavailable</h2>
        <p className="text-sm text-rose-700">{error || "Unable to fetch business data."}</p>
        <Link
          href="/onboarding"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white text-xs font-bold"
        >
          Set Up Business Profile <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const { profile, stats, invoiceStatusCounts, restaurantStats, recentInvoices, lowStockItems, recentExpenses } = data;
  const meta = VERTICAL_META[profile.vertical] || VERTICAL_META.other;
  const VerticalIcon = meta.icon;
  const currency = profile.currency || "INR";
  const collectedPct =
    stats.totalSales > 0 ? Math.min(100, Math.round((stats.totalCollected / stats.totalSales) * 100)) : 0;

  const isBrandNew =
    stats.totalDocuments === 0 && stats.totalParties === 0 && stats.totalItems === 0 && stats.totalExpenses === 0;

  const quickActions =
    profile.vertical === "restaurant"
      ? [
          { label: "Open POS", sub: "Tables, KOT & Bill", icon: Receipt, href: "/restaurant/pos", iconCls: "bg-[#100f23] text-[#f3d893]", hoverBorder: "hover:border-[#c99b3b]" },
          { label: "Kitchen Queue", sub: "Live KOT tickets", icon: LayoutGrid, href: "/restaurant/kds", iconCls: "bg-amber-50 text-amber-700", hoverBorder: "hover:border-amber-300" },
          { label: "Menu & Import", sub: "Add or bulk upload", icon: Package, href: "/restaurant/menu", iconCls: "bg-emerald-50 text-emerald-700", hoverBorder: "hover:border-emerald-300" },
          { label: "Growth & NFC", sub: "Loyalty + Reviews", icon: QrCode, href: "/restaurant/growth", iconCls: "bg-[#f3f0ff] text-[#4f28c9]", hoverBorder: "hover:border-[#4f28c9]/40" },
          { label: "Reports", sub: "Profit & top dishes", icon: FileSpreadsheet, href: "/restaurant/reports", iconCls: "bg-blue-50 text-blue-700", hoverBorder: "hover:border-blue-300" },
          { label: "Outlet & Staff", sub: "Info, FSSAI & roles", icon: Utensils, href: "/restaurant/outlet", iconCls: "bg-[#faf8f4] text-[#100f23]", hoverBorder: "hover:border-[#c99b3b]" },
        ]
      : profile.vertical === "realestate"
      ? [
          { label: "Add Property", sub: "Plot, flat or unit", icon: Building2, href: "/properties/new", iconCls: "bg-indigo-50 text-[#6730e3]", hoverBorder: "hover:border-indigo-300" },
          { label: "Properties", sub: "Listings & status", icon: LayoutGrid, href: "/properties", iconCls: "bg-blue-50 text-blue-600", hoverBorder: "hover:border-blue-300" },
          { label: "Leads & Clients", sub: "Buyers & tenants", icon: Users, href: "/parties", iconCls: "bg-emerald-50 text-emerald-600", hoverBorder: "hover:border-emerald-300" },
          { label: "New Invoice", sub: "Rent, booking & GST", icon: Receipt, href: "/invoices/new?clear=true", iconCls: "bg-violet-50 text-[#6730e3]", hoverBorder: "hover:border-violet-300" },
          { label: "Transactions", sub: "Bookings & receipts", icon: CreditCard, href: "/transactions", iconCls: "bg-amber-50 text-amber-600", hoverBorder: "hover:border-amber-300" },
          { label: "Commissions", sub: "Broker payouts", icon: IndianRupee, href: "/commissions", iconCls: "bg-rose-50 text-rose-600", hoverBorder: "hover:border-rose-300" },
        ]
      : [
          { label: "New Invoice", sub: "GST & UPI QR", icon: Receipt, href: "/invoices/new?clear=true", iconCls: "bg-violet-50 text-[#6730e3]", hoverBorder: "hover:border-violet-300" },
          { label: "Add Party", sub: "Customer / Supplier", icon: Users, href: "/parties", iconCls: "bg-blue-50 text-blue-600", hoverBorder: "hover:border-blue-300" },
          { label: "Add Item", sub: meta.itemLabel, icon: Package, href: "/inventory", iconCls: "bg-emerald-50 text-emerald-600", hoverBorder: "hover:border-emerald-300" },
          { label: "Quotation", sub: "Send estimate", icon: FileText, href: "/invoices/new?type=QUOTATION", iconCls: "bg-indigo-50 text-indigo-600", hoverBorder: "hover:border-indigo-300" },
          { label: "Add Expense", sub: "Track ITC", icon: CreditCard, href: "/expenses", iconCls: "bg-amber-50 text-amber-600", hoverBorder: "hover:border-amber-300" },
          { label: "GST Reports", sub: "GSTR-1 & HSN", icon: FileSpreadsheet, href: "/reports/gst", iconCls: "bg-rose-50 text-rose-600", hoverBorder: "hover:border-rose-300" },
        ];

  const statusRows = [
    { label: "Paid", count: invoiceStatusCounts.paid, color: "bg-emerald-500", text: "text-emerald-700" },
    { label: "Partially Paid", count: invoiceStatusCounts.partially_paid, color: "bg-amber-500", text: "text-amber-700" },
    { label: "Pending", count: invoiceStatusCounts.pending, color: "bg-blue-500", text: "text-blue-700" },
    { label: "Overdue", count: invoiceStatusCounts.overdue, color: "bg-rose-500", text: "text-rose-700" },
    { label: "Draft", count: invoiceStatusCounts.draft, color: "bg-slate-400", text: "text-slate-600" },
  ];
  const totalStatusCount = Math.max(
    1,
    statusRows.reduce((s, r) => s + r.count, 0)
  );

  const activeTheme = BANNER_THEMES[campaign?.theme || "clean"] || BANNER_THEMES.clean;
  const hasFestivalMotion = Boolean(campaign && campaign.theme !== "clean");

  return (
    <div className="space-y-6">
      {/* ═══════ Tenant-Specific Hero Banner (Festival & Ad Aware) ═══════ */}
      <section
        className={`relative overflow-hidden rounded-3xl p-6 sm:p-8 border transition-all duration-300 ${activeTheme.containerClass}`}
      >
        {campaign?.imageUrl && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={campaign.imageUrl}
              alt={campaign.title}
              className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-35"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0f172a]/90 via-[#1e1b4b]/75 to-[#0f172a]/55" />
          </>
        )}
        <div
          className={`pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full blur-3xl ${activeTheme.orb1Class} ${
            hasFestivalMotion ? "animate-pulse" : ""
          }`}
        />
        <div
          className={`pointer-events-none absolute -bottom-28 left-1/3 w-72 h-72 rounded-full blur-3xl ${activeTheme.orb2Class} ${
            hasFestivalMotion ? "animate-pulse" : ""
          }`}
          style={{ animationDelay: "1.2s" }}
        />

        {hasFestivalMotion && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <span className={`absolute top-5 right-1/4 w-2 h-2 rounded-full ${activeTheme.sparkleColor} animate-ping`} />
            <span
              className={`absolute bottom-6 right-1/3 w-1.5 h-1.5 rounded-full ${activeTheme.sparkleColor} animate-bounce`}
              style={{ animationDuration: "2.6s" }}
            />
            <span
              className={`absolute top-1/2 right-12 w-2 h-2 rounded-full ${activeTheme.sparkleColor} animate-pulse`}
            />
          </div>
        )}

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {campaign && (
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-extrabold uppercase tracking-wider ${activeTheme.accentBadgeClass}`}
                >
                  <span>{activeTheme.emoji}</span>
                  {campaign.title}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 border border-white/20 text-[10px] font-bold uppercase tracking-wider text-indigo-100">
                <VerticalIcon className="w-3.5 h-3.5 text-cyan-300" />
                {meta.label}
              </span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-400/15 border border-emerald-400/25 text-[10px] font-bold text-emerald-200 uppercase">
                {profile.planName} Plan
              </span>
              {profile.gstin && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-mono font-bold text-white">
                  GSTIN: {profile.gstin}
                </span>
              )}
              {profile.upiId && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-400/15 border border-sky-400/25 text-[10px] font-bold text-sky-200">
                  <QrCode className="w-3 h-3" /> UPI Active
                </span>
              )}
            </div>

            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
              {profile.businessName}
            </h1>
            <p className="mt-2 text-sm text-indigo-100/85 leading-relaxed max-w-xl">
              {campaign?.message ? `${campaign.message} · ${meta.subtitle}` : meta.subtitle}
            </p>
            {campaign?.ctaLabel && campaign?.ctaUrl && (
              <Link
                href={campaign.ctaUrl}
                className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold text-white transition"
              >
                {campaign.ctaLabel} <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {profile.vertical === "restaurant" ? (
              <>
                <Link
                  href="/restaurant/pos"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#100f23] hover:bg-[#faf8f4] text-xs sm:text-sm font-bold shadow-lg transition-all active:scale-[0.98]"
                >
                  <Plus className="w-4 h-4 text-[#4f28c9]" /> Open POS
                </Link>
                <Link
                  href="/restaurant/menu"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#4f28c9] to-[#c99b3b] hover:opacity-95 text-white text-xs sm:text-sm font-bold shadow-lg transition-all active:scale-[0.98]"
                >
                  <Package className="w-4 h-4" /> Menu &amp; Import
                </Link>
                <Link
                  href="/restaurant/kds"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs sm:text-sm font-semibold transition-all"
                >
                  <LayoutGrid className="w-4 h-4" /> Kitchen
                </Link>
                <Link
                  href="/restaurant/reports"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-indigo-100 hover:text-white text-xs sm:text-sm font-semibold transition-all"
                >
                  <BarChart3 className="w-4 h-4" /> Reports
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/invoices/new?clear=true"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs sm:text-sm font-bold shadow-lg transition-all active:scale-[0.98]"
                >
                  <Plus className="w-4 h-4 text-[#6730e3]" /> New Invoice
                </Link>
                <Link
                  href={profile.vertical === "realestate" ? "/properties" : "/inventory"}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#0ea5e9] hover:opacity-95 text-white text-xs sm:text-sm font-bold shadow-lg transition-all active:scale-[0.98]"
                >
                  {profile.vertical === "realestate" ? (
                    <>
                      <Building2 className="w-4 h-4" /> Properties
                    </>
                  ) : (
                    <>
                      <Package className="w-4 h-4" /> {meta.itemLabel}
                    </>
                  )}
                </Link>
                <Link
                  href="/parties"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs sm:text-sm font-semibold transition-all"
                >
                  <Users className="w-4 h-4" /> {profile.vertical === "realestate" ? "Leads & Clients" : "Parties"}
                </Link>
                <Link
                  href={profile.vertical === "realestate" ? "/commissions" : "/reports/gst"}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-indigo-100 hover:text-white text-xs sm:text-sm font-semibold transition-all"
                >
                  <BarChart3 className="w-4 h-4" /> {profile.vertical === "realestate" ? "Commissions" : "Reports"}
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* ═══════ Clean First-Run Checklist for Brand-New Businesses ═══════ */}
      {isBrandNew && (
        <section className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-violet-50 via-white to-sky-50 p-5 sm:p-6 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#6730e3] text-white text-[10px] font-bold uppercase tracking-wider mb-2">
                New Workspace Ready
              </span>
              <h2 className="font-heading text-lg sm:text-xl font-extrabold text-slate-900">
                Welcome to {profile.businessName}! Let&rsquo;s record your first transaction.
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                This workspace is completely isolated to your business. All invoices, parties, stock, and expenses start fresh at zero.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              {profile.vertical === "restaurant" ? (
                <>
                  <Link
                    href="/restaurant/menu?import=1"
                    className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#c99b3b] text-xs font-bold text-slate-700"
                  >
                    1. Add / Import Menu
                  </Link>
                  <Link
                    href="/restaurant/outlet"
                    className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#c99b3b] text-xs font-bold text-slate-700"
                  >
                    2. Outlet &amp; Printer
                  </Link>
                  <Link
                    href="/restaurant/pos"
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#161332] to-[#4f28c9] text-[#f3d893] text-xs font-bold shadow-md"
                  >
                    3. Open POS →
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href={profile.vertical === "realestate" ? "/properties/new" : "/inventory"}
                    className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-xs font-bold text-slate-700"
                  >
                    1. {profile.vertical === "realestate" ? "Add Property" : `Add ${meta.itemLabel}`}
                  </Link>
                  <Link
                    href="/parties"
                    className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-xs font-bold text-slate-700"
                  >
                    2. {profile.vertical === "realestate" ? "Add Lead / Client" : "Add Party"}
                  </Link>
                  <Link
                    href="/invoices/new?clear=true"
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white text-xs font-bold shadow-md"
                  >
                    3. Create Invoice →
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ═══════ Live DB KPI Cards (6 Cards) ═══════ */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <KpiCard
          label="Total Sales (Billed)"
          value={fmtMoney(stats.totalSales, currency)}
          icon={<IndianRupee className="w-5 h-5" />}
          iconBg="#f3e8ff"
          iconColor="#7c3aed"
          borderHover="#7c3aed"
          href="/invoices"
          sub={
            <>
              <span className="text-xs font-medium text-slate-500">
                {stats.totalInvoices} finalized invoice{stats.totalInvoices === 1 ? "" : "s"}
              </span>
              <span className="text-xs font-bold text-[#6730e3] inline-flex items-center gap-0.5">
                View <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </>
          }
        />

        <KpiCard
          label="Amount Collected"
          value={fmtMoney(stats.totalCollected, currency)}
          icon={<CheckCircle2 className="w-5 h-5" />}
          iconBg="#dcfce7"
          iconColor="#16a34a"
          borderHover="#16a34a"
          href="/invoices"
          sub={
            <div className="w-full space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="text-emerald-600">Collection rate</span>
                <span className="text-emerald-700 font-bold">{collectedPct}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500"
                  style={{ width: `${collectedPct}%` }}
                />
              </div>
            </div>
          }
        />

        <KpiCard
          label="Pending Receivables"
          value={fmtMoney(stats.totalReceivable, currency)}
          icon={<Clock className="w-5 h-5" />}
          iconBg="#fff7ed"
          iconColor="#ea580c"
          borderHover="#ea580c"
          href="/parties"
          sub={
            <>
              <span className="text-xs font-medium text-slate-500">
                Due from {stats.customersCount} customer{stats.customersCount === 1 ? "" : "s"}
              </span>
              <span className="text-xs font-bold text-orange-600 inline-flex items-center gap-0.5">
                Ledger <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </>
          }
        />

        <KpiCard
          label={profile.vertical === "realestate" ? "Properties & Listings" : `Total ${meta.itemLabel}`}
          value={stats.totalItems.toString()}
          icon={profile.vertical === "realestate" ? <Building2 className="w-5 h-5" /> : <Package className="w-5 h-5" />}
          iconBg="#e0f2fe"
          iconColor="#0284c7"
          borderHover="#0284c7"
          href={profile.vertical === "realestate" ? "/properties" : "/inventory"}
          sub={
            profile.vertical === "realestate" ? (
              <>
                <span className="text-xs font-medium text-slate-500">
                  Active listings &amp; units
                </span>
                <span className="text-xs font-bold text-sky-700 inline-flex items-center gap-0.5">
                  Properties <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </>
            ) : (
              <>
                <span className="text-xs font-medium text-slate-500">
                  Stock value: {fmtMoney(stats.totalStockValue, currency)}
                </span>
                <span
                  className={`text-xs font-bold ${
                    stats.lowStockCount > 0 ? "text-rose-600" : "text-emerald-600"
                  }`}
                >
                  {stats.lowStockCount > 0 ? `${stats.lowStockCount} low stock` : "Stock healthy"}
                </span>
              </>
            )
          }
        />

        <KpiCard
          label="Expenses & ITC"
          value={fmtMoney(stats.totalExpenses, currency)}
          icon={<Wallet className="w-5 h-5" />}
          iconBg="#fef3c7"
          iconColor="#d97706"
          borderHover="#d97706"
          href="/expenses"
          sub={
            <>
              <span className="text-xs font-medium text-slate-500">
                Input {profile.taxSystem || "GST"}: {fmtMoney(stats.totalInputGst, currency)}
              </span>
              <span className="text-xs font-bold text-amber-700 inline-flex items-center gap-0.5">
                Manage <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </>
          }
        />

        <KpiCard
          label="Estimated Net Profit"
          value={fmtMoney(stats.estimatedProfit, currency)}
          icon={<TrendingUp className="w-5 h-5" />}
          iconBg="#eef2ff"
          iconColor="#4f46e5"
          borderHover="#4f46e5"
          href="/reports/gst"
          sub={
            <>
              <span className="text-xs font-medium text-slate-500">
                Net {profile.taxSystem || "GST"}: {fmtMoney(stats.netGstPayable, currency)}
              </span>
              <span className="text-xs font-bold text-indigo-600 inline-flex items-center gap-0.5">
                Reports <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </>
          }
        />
      </section>

      {/* ═══════ Quick Action Buttons Deck ═══════ */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Quick Actions
          </h2>
          <Link
            href={profile.vertical === "restaurant" ? "/restaurant/pos" : "/invoices/new?clear=true"}
            className="text-xs font-bold text-[#6730e3] hover:underline inline-flex items-center gap-1"
          >
            {profile.vertical === "restaurant" ? "Open POS" : "Create Document"} <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                href={action.href}
                key={action.label}
                className={`group flex flex-col gap-2.5 p-3.5 bg-white border border-slate-200/80 rounded-2xl shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all ${action.hoverBorder}`}
              >
                <div className="flex items-center justify-between">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${action.iconCls} group-hover:scale-105 transition-transform`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-600 transition-colors" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 leading-tight">{action.label}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5 truncate">{action.sub}</div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ═══════ Live Operational Widgets ═══════ */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Invoices / Settled Bills */}
        <DashCard
          title={profile.vertical === "restaurant" ? "Recent Settled Bills" : "Recent Invoices"}
          subtitle={
            profile.vertical === "restaurant"
              ? `Latest POS bills for ${profile.businessName}`
              : `Latest bills created for ${profile.businessName}`
          }
          titleIcon={<Receipt className="w-4 h-4 text-[#6730e3]" />}
          actionHref="/invoices"
          actionLabel="View All"
        >
          {recentInvoices.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-violet-50 text-[#6730e3] flex items-center justify-center mx-auto">
                <Receipt className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800">No invoices yet</p>
              <p className="text-xs text-slate-500">Create your first GST invoice to see real-time totals here.</p>
              <Link
                href={profile.vertical === "restaurant" ? "/restaurant/pos" : "/invoices/new?clear=true"}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" /> {profile.vertical === "restaurant" ? "Open POS" : "Create Invoice"}
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-left border-collapse min-w-[400px]">
                <thead>
                  <tr className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                    <th className="py-2.5 px-2">Invoice</th>
                    <th className="py-2.5 px-2">Party</th>
                    <th className="py-2.5 px-2">Amount</th>
                    <th className="py-2.5 px-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-xs">
                  {recentInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-2 font-mono font-bold text-[#6730e3]">
                        <Link href={`/invoices/${inv.id}`} className="hover:underline">
                          {inv.invoiceNo}
                        </Link>
                      </td>
                      <td className="py-3 px-2 font-semibold text-slate-800 truncate max-w-[140px]">
                        {inv.client?.name || "Walk-in Customer"}
                      </td>
                      <td className="py-3 px-2 font-bold text-slate-900 tabular-nums">
                        {fmtMoney(inv.totalAmount, currency)}
                      </td>
                      <td className="py-3 px-2 text-right">
                        <StatusBadge status={inv.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DashCard>

        {/* Invoice Status Breakdown (or Live POS Order Breakdown for Restaurants) */}
        {profile.vertical === "restaurant" && restaurantStats ? (
          <DashCard
            title="Live POS Order Breakdown"
            subtitle="Running tables, KOT queue & order channels"
            titleIcon={<BarChart3 className="w-4 h-4 text-[#c99b3b]" />}
            actionHref="/restaurant/pos"
            actionLabel="Open POS"
          >
            <div className="space-y-3 py-1">
              {[
                {
                  label: "Running Tables",
                  count: restaurantStats.occupiedTables,
                  max: Math.max(1, restaurantStats.totalTables),
                  color: "bg-[#4f28c9]",
                  text: "text-[#4f28c9]",
                  suffix: ` / ${restaurantStats.totalTables}`,
                },
                {
                  label: "Active KOTs in Kitchen",
                  count: restaurantStats.activeKots,
                  max: Math.max(1, restaurantStats.activeKots + restaurantStats.settledOrdersCount),
                  color: "bg-amber-500",
                  text: "text-amber-700",
                  suffix: "",
                },
                {
                  label: "Dine-In Orders",
                  count: restaurantStats.dineInCount,
                  max: Math.max(
                    1,
                    restaurantStats.dineInCount +
                      restaurantStats.takeawayCount +
                      restaurantStats.deliveryCount
                  ),
                  color: "bg-[#100f23]",
                  text: "text-[#100f23]",
                  suffix: "",
                },
                {
                  label: "Takeaway Orders",
                  count: restaurantStats.takeawayCount,
                  max: Math.max(
                    1,
                    restaurantStats.dineInCount +
                      restaurantStats.takeawayCount +
                      restaurantStats.deliveryCount
                  ),
                  color: "bg-sky-500",
                  text: "text-sky-700",
                  suffix: "",
                },
                {
                  label: "Delivery Orders",
                  count: restaurantStats.deliveryCount,
                  max: Math.max(
                    1,
                    restaurantStats.dineInCount +
                      restaurantStats.takeawayCount +
                      restaurantStats.deliveryCount
                  ),
                  color: "bg-emerald-500",
                  text: "text-emerald-700",
                  suffix: "",
                },
              ].map((row) => {
                const pct = Math.min(100, Math.round((row.count / row.max) * 100));
                return (
                  <div key={row.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600">{row.label}</span>
                      <span className={`font-bold tabular-nums ${row.text}`}>
                        {row.count}
                        <span className="text-slate-400 font-medium">{row.suffix}</span>
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className={`h-full rounded-full ${row.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </DashCard>
        ) : (
          <DashCard
            title="Invoice Status Breakdown"
            subtitle="Live distribution across all documents"
            titleIcon={<BarChart3 className="w-4 h-4 text-blue-600" />}
            actionHref="/reports/gst"
            actionLabel="GST Report"
          >
            <div className="space-y-3.5 py-1">
              {statusRows.map((s) => {
                const pct = stats.totalDocuments > 0 ? Math.round((s.count / totalStatusCount) * 100) : 0;
                return (
                  <div key={s.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600">{s.label}</span>
                      <span className={`font-bold tabular-nums ${s.text}`}>
                        {s.count} <span className="text-slate-400 font-medium">({pct}%)</span>
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className={`h-full rounded-full ${s.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </DashCard>
        )}

        {/* Low Stock Alerts (or Sold-Out Menu Items for Restaurants) */}
        {profile.vertical === "restaurant" && restaurantStats ? (
          <DashCard
            title="Sold-Out Menu Alerts"
            subtitle="Dishes currently marked Out of Stock in POS"
            titleIcon={<AlertTriangle className="w-4 h-4 text-amber-500" />}
            actionHref="/restaurant/menu"
            actionLabel="Manage Menu"
          >
            {restaurantStats.outOfStockMenuItems.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
                <p className="text-xs font-semibold text-slate-600">
                  {restaurantStats.menuItemsCount === 0
                    ? "No menu dishes added yet. Add or import dishes to start billing."
                    : `All ${restaurantStats.menuItemsCount} dishes are live & available in POS.`}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {restaurantStats.outOfStockMenuItems.map((dish) => (
                  <div
                    key={dish.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl bg-amber-50/60 border border-amber-200/70 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{dish.name}</div>
                      <div className="text-[11px] text-slate-500">₹{dish.price.toFixed(0)} · {dish.foodType}</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-white border border-rose-200 text-rose-600 font-bold shrink-0">
                      Sold Out
                    </span>
                  </div>
                ))}
              </div>
            )}
          </DashCard>
        ) : (
          <DashCard
            title={`Low Stock ${meta.itemLabel}`}
            subtitle="Items at or below reorder threshold"
            titleIcon={<AlertTriangle className="w-4 h-4 text-amber-500" />}
            actionHref="/inventory"
            actionLabel="Open Inventory"
          >
            {lowStockItems.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
                <p className="text-xs font-semibold text-slate-600">
                  {stats.totalItems === 0
                    ? `No ${meta.itemLabel.toLowerCase()} added yet.`
                    : "All items are comfortably above threshold."}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {lowStockItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl bg-amber-50/60 border border-amber-200/70 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{item.name}</div>
                      <div className="text-[11px] text-slate-500">SKU: {item.sku || "—"}</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-white border border-amber-300 text-amber-700 font-bold tabular-nums shrink-0">
                      {item.stockQty} {item.unit} left
                    </span>
                  </div>
                ))}
              </div>
            )}
          </DashCard>
        )}

        {/* Recent Expenses */}
        <DashCard
          title={profile.vertical === "restaurant" ? "Recent Kitchen Expenses" : "Recent Expenses"}
          subtitle={
            profile.vertical === "restaurant"
              ? "Groceries, gas, packaging, salary & vendor bills"
              : "Latest recorded outflows and vendor bills"
          }
          titleIcon={<CreditCard className="w-4 h-4 text-rose-600" />}
          actionHref="/expenses"
          actionLabel="View Expenses"
        >
          {recentExpenses.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <Wallet className="w-7 h-7 text-slate-300 mx-auto" />
              <p className="text-xs font-semibold text-slate-600">No expenses recorded yet.</p>
              <Link
                href="/expenses"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#6730e3] hover:underline"
              >
                Record first expense <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentExpenses.map((exp) => (
                <div
                  key={exp.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl bg-slate-50/80 border border-slate-200/70 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">{exp.category}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {exp.vendorName || "General"} · {new Date(exp.date).toLocaleDateString("en-IN")}
                    </div>
                  </div>
                  <span className="font-extrabold text-rose-600 tabular-nums shrink-0">
                    {fmtMoney(exp.amount, currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </DashCard>
      </section>

      {/* Neon Realtime Live Feed */}
      <RealtimeLiveFeedCard />
    </div>
  );
}
