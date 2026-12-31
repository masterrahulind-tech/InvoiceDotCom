"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  Briefcase,
  Building,
  Building2,
  Car,
  Check,
  CheckCircle2,
  Factory,
  Gem,
  GraduationCap,
  Hammer,
  HeartPulse,
  Landmark,
  LayoutGrid,
  Loader2,
  Monitor,
  Palette,
  QrCode,
  Receipt,
  Scissors,
  Search,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sprout,
  Store,
  Truck,
  User,
  Users,
  Utensils,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { INDIAN_STATES, parseGstinDetails } from "@/lib/india-states";

type Step = 1 | 2 | 3 | 4 | 5;
type GstStatus = "registered" | "unregistered" | "composition";

interface CountryOption {
  id: string;
  code: string;
  name: string;
  currency: string;
  currencySymbol: string;
  taxSystem: string;
  timeZone: string;
  subtitle: string;
  activeTheme: string;
  pillTheme: string;
}

const COUNTRIES: CountryOption[] = [
  { id: "India", code: "IN", name: "India", currency: "INR", currencySymbol: "₹", taxSystem: "GST", timeZone: "Asia/Kolkata", subtitle: "CGST · SGST · IGST · GSTR-1", activeTheme: "border-orange-400 bg-gradient-to-r from-orange-50 via-white to-emerald-50 shadow-sm shadow-orange-200/60", pillTheme: "bg-gradient-to-r from-orange-500 to-emerald-600 text-white" },
  { id: "United States", code: "US", name: "United States", currency: "USD", currencySymbol: "$", taxSystem: "Sales Tax", timeZone: "America/New_York", subtitle: "State Sales Tax · 1099", activeTheme: "border-blue-500 bg-gradient-to-r from-blue-50 via-white to-rose-50 shadow-sm shadow-blue-200/60", pillTheme: "bg-gradient-to-r from-blue-700 to-rose-600 text-white" },
  { id: "United Kingdom", code: "GB", name: "United Kingdom", currency: "GBP", currencySymbol: "£", taxSystem: "VAT", timeZone: "Europe/London", subtitle: "UK VAT · MTD Ready", activeTheme: "border-indigo-500 bg-gradient-to-r from-indigo-50 via-white to-red-50 shadow-sm shadow-indigo-200/60", pillTheme: "bg-gradient-to-r from-blue-800 to-red-600 text-white" },
  { id: "UAE", code: "AE", name: "United Arab Emirates", currency: "AED", currencySymbol: "AED", taxSystem: "VAT", timeZone: "Asia/Dubai", subtitle: "5% VAT · TRN Invoices", activeTheme: "border-emerald-500 bg-gradient-to-r from-rose-50 via-white to-emerald-50 shadow-sm shadow-emerald-200/60", pillTheme: "bg-gradient-to-r from-emerald-600 to-slate-800 text-white" },
  { id: "Singapore", code: "SG", name: "Singapore", currency: "SGD", currencySymbol: "S$", taxSystem: "GST", timeZone: "Asia/Singapore", subtitle: "9% GST · InvoiceNow", activeTheme: "border-rose-500 bg-gradient-to-r from-rose-50 to-white shadow-sm shadow-rose-200/60", pillTheme: "bg-rose-600 text-white" },
  { id: "Australia", code: "AU", name: "Australia", currency: "AUD", currencySymbol: "A$", taxSystem: "GST", timeZone: "Australia/Sydney", subtitle: "10% GST · ABN Tax Bills", activeTheme: "border-sky-500 bg-gradient-to-r from-blue-50 via-white to-sky-50 shadow-sm shadow-sky-200/60", pillTheme: "bg-blue-700 text-white" },
  { id: "Canada", code: "CA", name: "Canada", currency: "CAD", currencySymbol: "C$", taxSystem: "GST/HST", timeZone: "America/Toronto", subtitle: "GST / HST / PST", activeTheme: "border-red-500 bg-gradient-to-r from-red-50 via-white to-red-50 shadow-sm shadow-red-200/60", pillTheme: "bg-red-600 text-white" },
  { id: "Saudi Arabia", code: "SA", name: "Saudi Arabia", currency: "SAR", currencySymbol: "SAR", taxSystem: "VAT", timeZone: "Asia/Riyadh", subtitle: "15% VAT · ZATCA Ready", activeTheme: "border-emerald-600 bg-gradient-to-r from-emerald-50 to-green-50 shadow-sm shadow-emerald-200/60", pillTheme: "bg-emerald-700 text-white" },
  { id: "European Union", code: "EU", name: "European Union", currency: "EUR", currencySymbol: "€", taxSystem: "VAT", timeZone: "Europe/Berlin", subtitle: "EU VAT · Multi-Country", activeTheme: "border-blue-600 bg-gradient-to-r from-blue-50 via-indigo-50/40 to-amber-50/50 shadow-sm shadow-blue-200/60", pillTheme: "bg-blue-700 text-amber-200" },
  { id: "Other", code: "GL", name: "Other Country", currency: "USD", currencySymbol: "$", taxSystem: "Tax", timeZone: "UTC", subtitle: "Custom tax & currency", activeTheme: "border-violet-500 bg-gradient-to-r from-violet-50 via-white to-fuchsia-50 shadow-sm shadow-violet-200/60", pillTheme: "bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white" },
];

function CountryFlag({ code }: { code: string }) {
  switch (code) {
    case "IN":
      return (
        <svg viewBox="0 0 36 24" className="w-10 h-7 rounded-lg shadow-xs ring-1 ring-black/10 shrink-0" aria-hidden="true">
          <rect width="36" height="8" y="0" fill="#FF9933" />
          <rect width="36" height="8" y="8" fill="#FFFFFF" />
          <rect width="36" height="8" y="16" fill="#138808" />
          <circle cx="18" cy="12" r="2.7" fill="none" stroke="#000080" strokeWidth="0.9" />
          <circle cx="18" cy="12" r="0.8" fill="#000080" />
        </svg>
      );
    case "US":
      return (
        <svg viewBox="0 0 36 24" className="w-10 h-7 rounded-lg shadow-xs ring-1 ring-black/10 shrink-0" aria-hidden="true">
          <rect width="36" height="24" fill="#FFFFFF" />
          <rect width="36" height="2.4" y="0" fill="#B22234" />
          <rect width="36" height="2.4" y="4.8" fill="#B22234" />
          <rect width="36" height="2.4" y="9.6" fill="#B22234" />
          <rect width="36" height="2.4" y="14.4" fill="#B22234" />
          <rect width="36" height="2.4" y="19.2" fill="#B22234" />
          <rect width="36" height="2.4" y="21.6" fill="#B22234" />
          <rect width="15" height="12" fill="#3C3B6E" />
          <circle cx="4" cy="3.5" r="0.9" fill="#FFFFFF" />
          <circle cx="7.5" cy="3.5" r="0.9" fill="#FFFFFF" />
          <circle cx="11" cy="3.5" r="0.9" fill="#FFFFFF" />
          <circle cx="5.7" cy="6.2" r="0.9" fill="#FFFFFF" />
          <circle cx="9.2" cy="6.2" r="0.9" fill="#FFFFFF" />
          <circle cx="4" cy="8.9" r="0.9" fill="#FFFFFF" />
          <circle cx="7.5" cy="8.9" r="0.9" fill="#FFFFFF" />
          <circle cx="11" cy="8.9" r="0.9" fill="#FFFFFF" />
        </svg>
      );
    case "GB":
      return (
        <svg viewBox="0 0 36 24" className="w-10 h-7 rounded-lg shadow-xs ring-1 ring-black/10 shrink-0" aria-hidden="true">
          <rect width="36" height="24" fill="#012169" />
          <path d="M0 0L36 24M36 0L0 24" stroke="#FFFFFF" strokeWidth="4.5" />
          <path d="M0 0L36 24M36 0L0 24" stroke="#C8102E" strokeWidth="2.2" />
          <path d="M18 0V24M0 12H36" stroke="#FFFFFF" strokeWidth="6.5" />
          <path d="M18 0V24M0 12H36" stroke="#C8102E" strokeWidth="3.8" />
        </svg>
      );
    case "AE":
      return (
        <svg viewBox="0 0 36 24" className="w-10 h-7 rounded-lg shadow-xs ring-1 ring-black/10 shrink-0" aria-hidden="true">
          <rect width="27" height="8" x="9" y="0" fill="#00732F" />
          <rect width="27" height="8" x="9" y="8" fill="#FFFFFF" />
          <rect width="27" height="8" x="9" y="16" fill="#000000" />
          <rect width="9" height="24" x="0" y="0" fill="#FF0000" />
        </svg>
      );
    case "SG":
      return (
        <svg viewBox="0 0 36 24" className="w-10 h-7 rounded-lg shadow-xs ring-1 ring-black/10 shrink-0" aria-hidden="true">
          <rect width="36" height="12" y="0" fill="#EF3340" />
          <rect width="36" height="12" y="12" fill="#FFFFFF" />
          <circle cx="9.5" cy="6" r="3.8" fill="#FFFFFF" />
          <circle cx="11" cy="6" r="3.2" fill="#EF3340" />
          <circle cx="12.5" cy="4.2" r="0.7" fill="#FFFFFF" />
          <circle cx="14.2" cy="5.6" r="0.7" fill="#FFFFFF" />
          <circle cx="13.5" cy="7.6" r="0.7" fill="#FFFFFF" />
          <circle cx="11.4" cy="7.6" r="0.7" fill="#FFFFFF" />
        </svg>
      );
    case "AU":
      return (
        <svg viewBox="0 0 36 24" className="w-10 h-7 rounded-lg shadow-xs ring-1 ring-black/10 shrink-0" aria-hidden="true">
          <rect width="36" height="24" fill="#00008B" />
          <rect width="16" height="11" fill="#012169" />
          <path d="M0 0L16 11M16 0L0 11" stroke="#FFFFFF" strokeWidth="2" />
          <path d="M8 0V11M0 5.5H16" stroke="#FFFFFF" strokeWidth="3" />
          <path d="M8 0V11M0 5.5H16" stroke="#C8102E" strokeWidth="1.6" />
          <circle cx="27" cy="6" r="1.2" fill="#FFFFFF" />
          <circle cx="30.5" cy="10.5" r="1.2" fill="#FFFFFF" />
          <circle cx="24" cy="12.5" r="1.2" fill="#FFFFFF" />
          <circle cx="27.5" cy="18" r="1.4" fill="#FFFFFF" />
          <circle cx="8" cy="17.5" r="1.8" fill="#FFFFFF" />
        </svg>
      );
    case "CA":
      return (
        <svg viewBox="0 0 36 24" className="w-10 h-7 rounded-lg shadow-xs ring-1 ring-black/10 shrink-0" aria-hidden="true">
          <rect width="9" height="24" x="0" fill="#FF0000" />
          <rect width="18" height="24" x="9" fill="#FFFFFF" />
          <rect width="9" height="24" x="27" fill="#FF0000" />
          <path d="M18 5.5L19.6 9.5L22.5 8.5L21 12L23 13.5L19.2 14.2L19.5 16H18.4V18.5H17.6V16H16.5L16.8 14.2L13 13.5L15 12L13.5 8.5L16.4 9.5Z" fill="#FF0000" />
        </svg>
      );
    case "SA":
      return (
        <svg viewBox="0 0 36 24" className="w-10 h-7 rounded-lg shadow-xs ring-1 ring-black/10 shrink-0" aria-hidden="true">
          <rect width="36" height="24" fill="#006C35" />
          <rect width="18" height="2" x="9" y="8" rx="1" fill="#FFFFFF" opacity="0.9" />
          <rect width="14" height="1.6" x="11" y="11.3" rx="0.8" fill="#FFFFFF" opacity="0.85" />
          <path d="M10 16.5H25.5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M23 15.2L26 16.5L23 17.8" fill="none" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "EU":
      return (
        <svg viewBox="0 0 36 24" className="w-10 h-7 rounded-lg shadow-xs ring-1 ring-black/10 shrink-0" aria-hidden="true">
          <rect width="36" height="24" fill="#003399" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const cx = 18 + Math.cos(rad) * 6.8;
            const cy = 12 + Math.sin(rad) * 6.8;
            return <circle key={deg} cx={cx} cy={cy} r="1.15" fill="#FFCC00" />;
          })}
        </svg>
      );
    default:
      return (
        <span className="w-10 h-7 rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white flex items-center justify-center text-[10px] font-extrabold shadow-xs ring-1 ring-black/10 shrink-0">
          GL
        </span>
      );
  }
}

interface EntityOption {
  id: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  tone: string;
}

const ENTITY_TYPES: EntityOption[] = [
  { id: "individual", title: "Individual / Freelancer", subtitle: "Consultant, tutor, creator, broker", icon: User, tone: "bg-sky-50 text-sky-600 border-sky-200" },
  { id: "proprietorship", title: "Sole Proprietorship", subtitle: "Single-owner shop, studio, or agency", icon: Store, tone: "bg-violet-50 text-[#6730e3] border-violet-200" },
  { id: "partnership", title: "Partnership / LLP", subtitle: "Two or more co-owners or partners", icon: Users, tone: "bg-emerald-50 text-emerald-600 border-emerald-200" },
  { id: "registered", title: "Private / Public Ltd (OPC)", subtitle: "Incorporated company or enterprise", icon: Building2, tone: "bg-blue-50 text-blue-600 border-blue-200" },
  { id: "trust", title: "Trust / NGO / Society", subtitle: "Educational, charitable, or non-profit", icon: Landmark, tone: "bg-amber-50 text-amber-600 border-amber-200" },
];

interface IndustryOption {
  id: string;
  label: string;
  tag: string;
  icon: LucideIcon;
  tone: string;
}

const INDUSTRIES: IndustryOption[] = [
  { id: "retail", label: "Retail & Kirana", tag: "Barcode & MRP", icon: Store, tone: "bg-violet-100 text-[#6730e3]" },
  { id: "wholesale", label: "Wholesale & Distribution", tag: "B2B & E-Way Bill", icon: Building, tone: "bg-blue-100 text-blue-700" },
  { id: "printing", label: "Printing & Graphics", tag: "Custom Job Bills", icon: Palette, tone: "bg-fuchsia-100 text-fuchsia-700" },
  { id: "freelance", label: "Services & Agency", tag: "Estimates & Retainers", icon: Briefcase, tone: "bg-indigo-100 text-indigo-700" },
  { id: "electronics", label: "Electronics & Mobile", tag: "IMEI & Warranty", icon: Smartphone, tone: "bg-cyan-100 text-cyan-700" },
  { id: "fashion", label: "Fashion & Apparel", tag: "Sizes & Retail POS", icon: Shirt, tone: "bg-pink-100 text-pink-700" },
  { id: "restaurant", label: "Food & Restaurant", tag: "Fast KOT / Thermal", icon: Utensils, tone: "bg-orange-100 text-orange-700" },
  { id: "healthcare", label: "Pharmacy & Healthcare", tag: "HSN & Batch Bills", icon: HeartPulse, tone: "bg-rose-100 text-rose-700" },
  { id: "realestate", label: "Real Estate & Property", tag: "Rent & Brokerage", icon: Landmark, tone: "bg-amber-100 text-amber-700" },
  { id: "manufacturing", label: "Manufacturing", tag: "Raw Material & B2B", icon: Factory, tone: "bg-slate-200 text-slate-700" },
  { id: "logistics", label: "Logistics & Transport", tag: "Challan & E-Way", icon: Truck, tone: "bg-teal-100 text-teal-700" },
  { id: "automotive", label: "Automotive & Garage", tag: "Parts & Service", icon: Car, tone: "bg-red-100 text-red-700" },
  { id: "hardware", label: "Hardware & Construction", tag: "Bulk Units & GST", icon: Hammer, tone: "bg-yellow-100 text-amber-800" },
  { id: "education", label: "Education & Coaching", tag: "Fees & Receipts", icon: GraduationCap, tone: "bg-sky-100 text-sky-700" },
  { id: "tech", label: "IT & Software", tag: "SAC & Recurring", icon: Monitor, tone: "bg-indigo-100 text-blue-700" },
  { id: "jewellery", label: "Jewellery & Gems", tag: "High-Value Invoices", icon: Gem, tone: "bg-amber-100 text-yellow-700" },
  { id: "wellness", label: "Salon & Wellness", tag: "Quick POS Print", icon: Scissors, tone: "bg-rose-100 text-pink-700" },
  { id: "ecommerce", label: "E-Commerce", tag: "Orders & Dispatch", icon: ShoppingBag, tone: "bg-emerald-100 text-emerald-700" },
  { id: "agriculture", label: "Agriculture & Dairy", tag: "Exempt & GST Mix", icon: Sprout, tone: "bg-green-100 text-green-700" },
  { id: "other", label: "Other Business", tag: "Flexible Setup", icon: LayoutGrid, tone: "bg-purple-100 text-purple-700" },
];

const STEPS: { id: Step; label: string; short: string }[] = [
  { id: 1, label: "Location & Tax", short: "Location" },
  { id: 2, label: "Entity & GST Status", short: "Entity" },
  { id: 3, label: "Business Category", short: "Category" },
  { id: 4, label: "Business Profile", short: "Profile" },
  { id: 5, label: "Plan & Launch", short: "Launch" },
];

const DRAFT_STORAGE_KEY = "idc_onboarding_draft_v2";

export function OnboardingWizard() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Searches
  const [countrySearch, setCountrySearch] = useState("");
  const [industrySearch, setIndustrySearch] = useState("");

  // Form State
  const [country, setCountry] = useState("India");
  const [entityType, setEntityType] = useState("proprietorship");
  const [gstStatus, setGstStatus] = useState<GstStatus>("registered");
  const [businessType, setBusinessType] = useState("retail");
  const [planId, setPlanId] = useState<"free" | "pro">("free");
  const [orgInfo, setOrgInfo] = useState({
    name: "",
    gstin: "",
    pan: "",
    stateCode: "27",
    address: "",
    upiId: "",
    currency: "INR",
    taxSystem: "GST",
    timeZone: "Asia/Kolkata",
    language: "English",
  });

  const draftLoadedRef = useRef(false);

  // Load saved draft after mount without triggering cascading sync renders
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
        if (saved) {
          const draft = JSON.parse(saved) as {
            country?: string;
            entityType?: string;
            gstStatus?: GstStatus;
            businessType?: string;
            planId?: "free" | "pro";
            orgInfo?: Partial<typeof orgInfo>;
          };
          if (draft.country) setCountry(draft.country);
          if (draft.entityType) setEntityType(draft.entityType);
          if (draft.gstStatus) setGstStatus(draft.gstStatus);
          if (draft.businessType) setBusinessType(draft.businessType);
          if (draft.planId) setPlanId(draft.planId);
          if (draft.orgInfo) {
            setOrgInfo((prev) => ({ ...prev, ...draft.orgInfo }));
          }
        }
      } catch {
        // Ignore malformed draft
      } finally {
        draftLoadedRef.current = true;
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Persist draft after initial load
  useEffect(() => {
    if (!draftLoadedRef.current) return;
    try {
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ country, entityType, gstStatus, businessType, planId, orgInfo })
      );
    } catch {
      // Storage unavailable
    }
  }, [country, entityType, gstStatus, businessType, planId, orgInfo]);

  const selectedCountry = useMemo(
    () => COUNTRIES.find((c) => c.id === country) || COUNTRIES[0],
    [country]
  );

  const selectedEntity = useMemo(
    () => ENTITY_TYPES.find((e) => e.id === entityType) || ENTITY_TYPES[0],
    [entityType]
  );

  const selectedIndustry = useMemo(
    () => INDUSTRIES.find((i) => i.id === businessType) || INDUSTRIES[0],
    [businessType]
  );

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter((c) =>
      `${c.name} ${c.currency} ${c.taxSystem} ${c.subtitle}`.toLowerCase().includes(q)
    );
  }, [countrySearch]);

  const filteredIndustries = useMemo(() => {
    const q = industrySearch.trim().toLowerCase();
    if (!q) return INDUSTRIES;
    return INDUSTRIES.filter((i) =>
      `${i.label} ${i.tag}`.toLowerCase().includes(q)
    );
  }, [industrySearch]);

  const isIndia = country === "India";
  const gstinCheck = useMemo(() => {
    if (!orgInfo.gstin.trim()) return { empty: true, valid: false as const };
    const details = parseGstinDetails(orgInfo.gstin);
    return { empty: false, ...details };
  }, [orgInfo.gstin]);

  const isUpiValid =
    !orgInfo.upiId.trim() ||
    /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/.test(orgInfo.upiId.trim());

  const canProceedStep4 =
    orgInfo.name.trim().length >= 2 &&
    isUpiValid &&
    (!isIndia || gstStatus === "unregistered" || gstinCheck.empty || gstinCheck.valid);

  const handleSelectCountry = (c: CountryOption) => {
    setCountry(c.id);
    setOrgInfo((prev) => ({
      ...prev,
      currency: c.currency,
      taxSystem: c.taxSystem,
      timeZone: c.timeZone,
    }));
  };

  const handleGstinChange = (rawVal: string) => {
    const value = rawVal.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 15);
    const parsed = parseGstinDetails(value);
    setOrgInfo((prev) => ({
      ...prev,
      gstin: value,
      ...(parsed.valid && parsed.stateCode ? { stateCode: parsed.stateCode } : {}),
      ...(parsed.valid && parsed.pan ? { pan: parsed.pan } : {}),
    }));
  };

  const goNext = () => {
    setError(null);
    setStep((s) => Math.min(5, s + 1) as Step);
  };

  const goBack = () => {
    setError(null);
    setStep((s) => Math.max(1, s - 1) as Step);
  };

  const handleLaunch = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          country,
          entityType,
          gstStatus,
          businessType,
          planId,
          orgInfo: {
            ...orgInfo,
            name: orgInfo.name.trim(),
            gstin: gstStatus !== "unregistered" ? orgInfo.gstin.trim() || null : null,
            pan: orgInfo.pan.trim() || null,
            address: orgInfo.address.trim() || null,
            upiId: orgInfo.upiId.trim() || null,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to provision workspace");
      }

      try {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // Ignore
      }

      router.push("/dashboard");
      router.refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to launch workspace");
    } finally {
      setLoading(false);
    }
  };

  const stateName =
    INDIAN_STATES.find((s) => s.code === orgInfo.stateCode)?.name || "Maharashtra";

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-gradient-to-br from-violet-100/70 via-indigo-50/50 to-sky-100/70 flex flex-col lg:flex-row font-sans">
      {/* ═══════ Left Brand + Live Workspace Preview Panel ═══════ */}
      <aside className="relative w-full lg:w-[370px] xl:w-[400px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen lg:overflow-hidden bg-gradient-to-br from-[#1e0b4b] via-[#311b92] to-[#1d4ed8] text-white p-5 lg:px-6 lg:py-5 flex flex-col justify-between shadow-2xl">
        <div className="pointer-events-none absolute -top-20 -left-20 w-72 h-72 rounded-full bg-fuchsia-500/35 blur-[95px]" />
        <div className="pointer-events-none absolute top-1/2 -right-24 w-64 h-64 rounded-full bg-cyan-400/25 blur-[90px]" />
        <div className="pointer-events-none absolute -bottom-24 left-10 w-64 h-64 rounded-full bg-emerald-400/20 blur-[90px]" />

        <div className="relative z-10 space-y-3">
          {/* Logo */}
          <div className="flex items-center justify-between gap-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#6730e3] to-[#2563eb] flex items-center justify-center shadow-lg shadow-indigo-500/30 ring-1 ring-white/20">
                <Receipt className="w-5 h-5 text-white" />
              </span>
              <span className="flex flex-col leading-none">
                <span className="font-heading text-[18px] font-extrabold tracking-tight text-white">
                  Invoice<span className="font-normal text-indigo-300">DotCom</span>
                </span>
                <span className="mt-1 inline-flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.12em] text-indigo-200/80">
                  <span className="px-1.5 py-0.5 rounded bg-white/15 text-white font-extrabold leading-none">
                    IDC
                  </span>
                  Workspace Setup
                </span>
              </span>
            </Link>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-indigo-100">
              Step {step} / 5
            </span>
          </div>

          {/* Desktop Heading + Live Preview Card */}
          <div className="hidden lg:block space-y-3">
            <div>
              <h1 className="font-heading text-lg xl:text-xl font-extrabold tracking-tight leading-snug">
                Configure your billing workspace in 60 seconds.
              </h1>
              <p className="mt-1 text-[11.5px] text-indigo-100/85 leading-relaxed">
                Every setting updates your GST tax engine, templates, and presets automatically.
              </p>
            </div>

            {/* Live Preview Card */}
            <div className="rounded-2xl border border-white/15 bg-white/[0.07] backdrop-blur-md p-3.5 space-y-2.5 shadow-xl">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-200">
                  Live Workspace Preview
                </span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Ready
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#6730e3] to-[#2563eb] flex items-center justify-center font-extrabold text-sm shadow-md">
                  {(orgInfo.name.trim()[0] || "I").toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-white truncate">
                    {orgInfo.name.trim() || "Your Business Name"}
                  </div>
                  <div className="text-xs text-slate-300 truncate">
                    {selectedIndustry.label} · {selectedEntity.title}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                <div className="rounded-xl bg-white/[0.06] border border-white/10 p-2.5">
                  <div className="text-slate-400 font-semibold">Region &amp; Tax</div>
                  <div className="text-white font-bold mt-0.5">
                    {selectedCountry.code} · {orgInfo.currency} · {orgInfo.taxSystem}
                  </div>
                </div>
                <div className="rounded-xl bg-white/[0.06] border border-white/10 p-2.5">
                  <div className="text-slate-400 font-semibold">Preset Mode</div>
                  <div className="text-sky-300 font-bold mt-0.5 truncate">
                    {selectedIndustry.tag}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-bold">
                <span className="px-2 py-0.5 rounded-md bg-white/10 text-indigo-100">
                  {gstStatus === "registered"
                    ? orgInfo.gstin || "GST Registered"
                    : gstStatus === "composition"
                    ? "Composition Scheme"
                    : "Unregistered"}
                </span>
                {isIndia && (
                  <span className="px-2 py-0.5 rounded-md bg-white/10 text-indigo-100">
                    State: {orgInfo.stateCode} ({stateName})
                  </span>
                )}
                {orgInfo.upiId.trim() && isUpiValid && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-200">
                    <QrCode className="w-3 h-3" /> UPI QR Active
                  </span>
                )}
              </div>
            </div>

            {/* Vertical Stepper */}
            <nav aria-label="Setup steps" className="space-y-1">
              {STEPS.map((s) => {
                const done = step > s.id;
                const active = step === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => s.id <= step && setStep(s.id)}
                    disabled={s.id > step}
                    className={`w-full flex items-center gap-2.5 text-left transition-all rounded-xl px-2 py-1 ${
                      active
                        ? "bg-white/10 text-white"
                        : done
                        ? "text-indigo-200 hover:bg-white/5 cursor-pointer"
                        : "text-slate-500 cursor-default"
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0 ${
                        done
                          ? "bg-emerald-500 text-white"
                          : active
                          ? "bg-white text-[#0b0e17]"
                          : "border border-white/20 text-slate-400"
                      }`}
                    >
                      {done ? <Check className="w-3.5 h-3.5" /> : s.id}
                    </span>
                    <span className="text-xs font-bold">{s.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="relative z-10 hidden lg:flex items-center justify-center gap-2 text-[11px] text-indigo-100/80 font-semibold pt-3 mt-2 border-t border-white/10">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          Encrypted workspace · Auto-saved locally
        </div>
      </aside>

      {/* ═══════ Right Wizard Form Area ═══════ */}
      <main className="relative flex-1 min-w-0 flex flex-col items-center justify-start lg:justify-center p-3 sm:p-5 lg:p-6 overflow-x-clip">
        <div className="pointer-events-none absolute -top-24 right-10 w-80 h-80 rounded-full bg-violet-400/20 blur-[110px]" />
        <div className="pointer-events-none absolute -bottom-24 left-10 w-80 h-80 rounded-full bg-sky-400/20 blur-[110px]" />
        <div className="relative z-10 w-full max-w-4xl bg-white/95 backdrop-blur-xl rounded-2xl sm:rounded-3xl border border-white shadow-[0_24px_70px_rgba(79,70,229,0.14)] overflow-hidden flex flex-col my-auto">
          {/* Colorful Progress Bar */}
          <div className="w-full h-1.5 bg-slate-100">
            <div
              className="h-full bg-gradient-to-r from-[#7c3aed] via-[#4f46e5] to-[#06b6d4] transition-all duration-300 ease-out shadow-sm"
              style={{ width: `${(step / 5) * 100}%` }}
            />
          </div>

          <div className="p-4 sm:p-6 lg:p-6 flex-1 flex flex-col">
            {/* Mobile Compact Step Tabs */}
            <div className="lg:hidden flex items-center justify-between gap-1 mb-5 pb-4 border-b border-slate-100 overflow-x-auto">
              {STEPS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => s.id <= step && setStep(s.id)}
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap transition-colors ${
                    step === s.id
                      ? "bg-[#6730e3] text-white"
                      : step > s.id
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-400"
                  }`}
                >
                  {s.id}. {s.short}
                </button>
              ))}
            </div>

            {error && (
              <div className="mb-5 flex items-start gap-2.5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* ── STEP 1: Location & Tax Region ── */}
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                    Business Location &amp; Tax Region
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Select your operating country to auto-configure currency, tax rules, and timezone.
                  </p>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search country, currency (INR, USD, AED), or tax..."
                    value={countrySearch}
                    onChange={(e) => setCountrySearch(e.target.value)}
                    className="w-full h-10 pl-10 pr-4 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 focus:bg-white focus:border-[#6730e3] focus:outline-none transition-colors"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {filteredCountries.map((c) => {
                    const active = country === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleSelectCountry(c)}
                        className={`flex items-center gap-3 p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                          active
                            ? c.activeTheme
                            : "border-slate-200/80 bg-white hover:border-indigo-200 hover:bg-slate-50/70"
                        }`}
                      >
                        <CountryFlag code={c.code} />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold text-slate-900 truncate flex items-center justify-between gap-2">
                            <span>{c.name}</span>
                            <span
                              className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md shrink-0 ${
                                active
                                  ? c.pillTheme
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {c.currency}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                            {c.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ── STEP 2: Entity Type & GST Status ── */}
            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-heading text-2xl sm:text-[26px] font-extrabold text-slate-900 tracking-tight">
                    Entity Type &amp; Tax Registration
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Tell us how your business is structured so invoice headers and tax rules match.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ENTITY_TYPES.map((et, idx) => {
                    const Icon = et.icon;
                    const active = entityType === et.id;
                    const isLastOdd = idx === ENTITY_TYPES.length - 1 && ENTITY_TYPES.length % 2 === 1;
                    return (
                      <button
                        key={et.id}
                        type="button"
                        onClick={() => setEntityType(et.id)}
                        className={`flex items-center gap-3.5 p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                          isLastOdd ? "sm:col-span-2" : ""
                        } ${
                          active
                            ? "border-[#6730e3] bg-gradient-to-r from-violet-50 to-indigo-50/60 shadow-sm shadow-indigo-200/50"
                            : "border-slate-200/80 bg-white hover:border-indigo-200 hover:bg-slate-50/70"
                        }`}
                      >
                        <span
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-all ${
                            active
                              ? "bg-gradient-to-br from-[#6730e3] to-[#2563eb] text-white border-transparent shadow-md shadow-indigo-500/25"
                              : et.tone
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-bold text-slate-900 truncate">
                            {et.title}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 truncate">{et.subtitle}</div>
                        </div>
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center border-2 shrink-0 ${
                            active
                              ? "border-[#6730e3] bg-[#6730e3] text-white"
                              : "border-slate-300"
                          }`}
                        >
                          {active && <Check className="w-3 h-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Tax / GST Status Selector */}
                <div className="pt-1">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                    {selectedCountry.taxSystem} Registration Status
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {[
                      { id: "registered" as const, label: `${selectedCountry.taxSystem} Registered`, sub: "Add tax ID / GSTIN" },
                      { id: "unregistered" as const, label: "Unregistered", sub: "No tax charged yet" },
                      { id: "composition" as const, label: "Composition", sub: "Flat quarterly scheme" },
                    ].map((opt) => {
                      const active = gstStatus === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setGstStatus(opt.id)}
                          className={`flex items-center justify-between gap-2 p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                            active
                              ? "border-[#6730e3] bg-violet-50/80 shadow-xs"
                              : "border-slate-200 bg-slate-50/60 hover:border-indigo-200"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className={`text-xs font-bold ${active ? "text-[#6730e3]" : "text-slate-800"}`}>
                              {opt.label}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 truncate">{opt.sub}</div>
                          </div>
                          {active && (
                            <span className="w-4 h-4 rounded-full bg-[#6730e3] text-white flex items-center justify-center shrink-0">
                              <Check className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ── STEP 3: Business Category ── */}
            {step === 3 && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-2xl sm:text-[26px] font-extrabold text-slate-900 tracking-tight">
                      Choose Your Industry
                    </h2>
                    <p className="text-sm text-slate-500 mt-0.5">
                      Tailors invoice defaults, units, and shortcuts for your business.
                    </p>
                  </div>
                  <div className="relative w-full sm:w-64 shrink-0">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search industries..."
                      value={industrySearch}
                      onChange={(e) => setIndustrySearch(e.target.value)}
                      className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50/70 text-xs sm:text-sm text-slate-900 focus:bg-white focus:border-[#6730e3] focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {filteredIndustries.map((ind) => {
                    const Icon = ind.icon;
                    const active = businessType === ind.id;
                    return (
                      <button
                        key={ind.id}
                        type="button"
                        onClick={() => setBusinessType(ind.id)}
                        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border-2 text-left transition-all cursor-pointer min-w-0 ${
                          active
                            ? "border-[#6730e3] bg-gradient-to-r from-violet-50 to-indigo-50/70 shadow-sm shadow-indigo-200/50"
                            : "border-slate-200/80 bg-white hover:border-indigo-200 hover:bg-slate-50/70"
                        }`}
                      >
                        <span
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-all ${
                            active
                              ? "bg-gradient-to-br from-[#6730e3] to-[#2563eb] text-white shadow-sm"
                              : ind.tone
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-900 truncate leading-tight">
                            {ind.label}
                          </div>
                          <div className="text-[10.5px] text-slate-500 mt-0.5 truncate leading-tight">
                            {ind.tag}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ── STEP 4: Business Profile & Billing Setup ── */}
            {step === 4 && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                    Business &amp; Billing Details
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    These appear on your invoices. Entering a GSTIN auto-fills your State and PAN.
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Business / Legal Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Savera Graphics & Enterprises"
                      value={orgInfo.name}
                      onChange={(e) => setOrgInfo((prev) => ({ ...prev, name: e.target.value }))}
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm font-medium text-slate-900 focus:bg-white focus:border-[#6730e3] focus:outline-none"
                    />
                  </div>

                  {gstStatus !== "unregistered" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          {isIndia ? "GSTIN (15 chars, optional now)" : `${selectedCountry.taxSystem} ID (optional)`}
                        </label>
                        <input
                          type="text"
                          placeholder={isIndia ? "27AAPFU0939F1ZV" : "Tax registration number"}
                          value={orgInfo.gstin}
                          onChange={(e) =>
                            isIndia
                              ? handleGstinChange(e.target.value)
                              : setOrgInfo((prev) => ({ ...prev, gstin: e.target.value.toUpperCase() }))
                          }
                          className={`w-full h-11 px-3.5 rounded-xl border text-sm font-mono uppercase focus:outline-none ${
                            isIndia && !gstinCheck.empty
                              ? gstinCheck.valid
                                ? "border-emerald-400 bg-emerald-50/40 focus:border-emerald-500"
                                : "border-rose-300 bg-rose-50/40 focus:border-rose-500"
                              : "border-slate-200 bg-slate-50/60 focus:bg-white focus:border-[#6730e3]"
                          }`}
                        />
                        {isIndia && !gstinCheck.empty && (
                          <p
                            className={`text-[11px] font-semibold mt-1 ${
                              gstinCheck.valid ? "text-emerald-600" : "text-rose-600"
                            }`}
                          >
                            {gstinCheck.valid
                              ? `Valid GSTIN · Auto-filled State (${gstinCheck.stateCode}) & PAN`
                              : "Enter a valid 15-character GSTIN format"}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          PAN (auto-filled from GSTIN)
                        </label>
                        <input
                          type="text"
                          placeholder="AAPFU0939F"
                          maxLength={10}
                          value={orgInfo.pan}
                          onChange={(e) =>
                            setOrgInfo((prev) => ({
                              ...prev,
                              pan: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                            }))
                          }
                          className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm font-mono uppercase focus:bg-white focus:border-[#6730e3] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {isIndia ? (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Business State (Place of Supply)
                        </label>
                        <select
                          value={orgInfo.stateCode}
                          onChange={(e) =>
                            setOrgInfo((prev) => ({ ...prev, stateCode: e.target.value }))
                          }
                          className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50/60 text-sm text-slate-900 focus:bg-white focus:border-[#6730e3] focus:outline-none"
                        >
                          {INDIAN_STATES.map((st) => (
                            <option key={st.code} value={st.code}>
                              {st.code} — {st.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Currency
                        </label>
                        <select
                          value={orgInfo.currency}
                          onChange={(e) =>
                            setOrgInfo((prev) => ({ ...prev, currency: e.target.value }))
                          }
                          className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50/60 text-sm text-slate-900 focus:bg-white focus:border-[#6730e3] focus:outline-none"
                        >
                          <option value="INR">INR (₹)</option>
                          <option value="USD">USD ($)</option>
                          <option value="GBP">GBP (£)</option>
                          <option value="EUR">EUR (€)</option>
                          <option value="AED">AED</option>
                          <option value="SGD">SGD (S$)</option>
                          <option value="AUD">AUD (A$)</option>
                          <option value="CAD">CAD (C$)</option>
                          <option value="SAR">SAR</option>
                        </select>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        UPI ID for Invoice QR (optional)
                      </label>
                      <input
                        type="text"
                        placeholder="yourshop@okaxis"
                        value={orgInfo.upiId}
                        onChange={(e) =>
                          setOrgInfo((prev) => ({ ...prev, upiId: e.target.value.trim() }))
                        }
                        className={`w-full h-11 px-3.5 rounded-xl border text-sm focus:outline-none ${
                          !isUpiValid
                            ? "border-rose-300 bg-rose-50/40 focus:border-rose-500"
                            : "border-slate-200 bg-slate-50/60 focus:bg-white focus:border-[#6730e3]"
                        }`}
                      />
                      {!isUpiValid && (
                        <p className="text-[11px] font-semibold text-rose-600 mt-1">
                          Format example: name@okaxis
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Business Address (optional — appears on invoices)
                    </label>
                    <input
                      type="text"
                      placeholder="Shop / Office no., Street, City, PIN"
                      value={orgInfo.address}
                      onChange={(e) => setOrgInfo((prev) => ({ ...prev, address: e.target.value }))}
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm text-slate-900 focus:bg-white focus:border-[#6730e3] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ── STEP 5: Plan & Final Review ── */}
            {step === 5 && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                    Select Plan &amp; Launch Workspace
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Start free forever — upgrade anytime from your billing settings.
                  </p>
                </div>

                {/* Plan Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <button
                    type="button"
                    onClick={() => setPlanId("free")}
                    className={`p-5 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col ${
                      planId === "free"
                        ? "border-[#6730e3] bg-gradient-to-br from-violet-50 via-white to-emerald-50/70 shadow-lg shadow-violet-500/15"
                        : "border-slate-200 bg-white hover:border-indigo-200"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#6730e3]">
                        Starter
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                        Recommended
                      </span>
                    </div>
                    <div className="text-2xl font-extrabold text-slate-900">
                      ₹0 <span className="text-xs font-semibold text-slate-500">/ forever</span>
                    </div>
                    <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
                      <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> GST Invoices &amp; UPI QR</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Party Ledger &amp; Inventory</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> GSTR-1 &amp; HSN Summary</li>
                    </ul>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPlanId("pro")}
                    className={`p-5 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col ${
                      planId === "pro"
                        ? "border-indigo-600 bg-gradient-to-br from-[#311b92] via-[#4338ca] to-[#2563eb] text-white shadow-xl shadow-indigo-500/30"
                        : "border-slate-200 bg-white hover:border-indigo-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className={`text-xs font-extrabold uppercase tracking-wider ${planId === "pro" ? "text-sky-300" : "text-slate-500"}`}>
                        Professional
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${planId === "pro" ? "bg-white/15 text-white" : "bg-slate-100 text-slate-600"}`}>
                        Upgrade Later
                      </span>
                    </div>
                    <div className={`text-2xl font-extrabold ${planId === "pro" ? "text-white" : "text-slate-900"}`}>
                      ₹499 <span className={`text-xs font-semibold ${planId === "pro" ? "text-slate-300" : "text-slate-500"}`}>/ mo</span>
                    </div>
                    <ul className={`mt-3 space-y-1.5 text-xs ${planId === "pro" ? "text-slate-200" : "text-slate-600"}`}>
                      <li className="flex items-center gap-2"><CheckCircle2 className={`w-3.5 h-3.5 ${planId === "pro" ? "text-emerald-400" : "text-emerald-600"}`} /> Multi-branch &amp; Staff Roles</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className={`w-3.5 h-3.5 ${planId === "pro" ? "text-emerald-400" : "text-emerald-600"}`} /> Advanced Profit Reports</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className={`w-3.5 h-3.5 ${planId === "pro" ? "text-emerald-400" : "text-emerald-600"}`} /> Priority Support</li>
                    </ul>
                  </button>
                </div>

                {planId === "pro" && (
                  <p className="text-xs text-slate-600 bg-indigo-50/70 border border-indigo-100 rounded-xl px-4 py-2.5">
                    Your workspace launches on the <strong>Starter (Free)</strong> plan today. Paid activation happens securely after billing setup — no card charged now.
                  </p>
                )}

                {/* Summary Review */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                    Review Your Setup
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="flex justify-between gap-2 bg-white rounded-xl px-3 py-2 border border-slate-200/70">
                      <span className="text-slate-500">Business</span>
                      <button type="button" onClick={() => setStep(4)} className="font-bold text-slate-900 hover:text-[#6730e3] truncate cursor-pointer">
                        {orgInfo.name || "—"}
                      </button>
                    </div>
                    <div className="flex justify-between gap-2 bg-white rounded-xl px-3 py-2 border border-slate-200/70">
                      <span className="text-slate-500">Location</span>
                      <button type="button" onClick={() => setStep(1)} className="font-bold text-slate-900 hover:text-[#6730e3] cursor-pointer">
                        {selectedCountry.name} ({orgInfo.currency})
                      </button>
                    </div>
                    <div className="flex justify-between gap-2 bg-white rounded-xl px-3 py-2 border border-slate-200/70">
                      <span className="text-slate-500">Entity</span>
                      <button type="button" onClick={() => setStep(2)} className="font-bold text-slate-900 hover:text-[#6730e3] truncate cursor-pointer">
                        {selectedEntity.title}
                      </button>
                    </div>
                    <div className="flex justify-between gap-2 bg-white rounded-xl px-3 py-2 border border-slate-200/70">
                      <span className="text-slate-500">Industry</span>
                      <button type="button" onClick={() => setStep(3)} className="font-bold text-slate-900 hover:text-[#6730e3] truncate cursor-pointer">
                        {selectedIndustry.label}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── Navigation Footer ── */}
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={goBack}
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-1.5 h-11 px-4 sm:px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-bold text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
              ) : (
                <Link
                  href="/dashboard"
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
                >
                  Skip for now
                </Link>
              )}

              {step < 5 ? (
                <button
                  type="button"
                  onClick={goNext}
                  disabled={step === 4 && !canProceedStep4}
                  className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-gradient-to-r from-[#7c3aed] via-[#4f46e5] to-[#0ea5e9] hover:opacity-95 text-white text-sm font-bold shadow-lg shadow-indigo-500/30 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex-1 sm:flex-none max-w-[200px]"
                >
                  Continue <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleLaunch}
                  disabled={loading || !canProceedStep4}
                  className="inline-flex items-center justify-center gap-2 h-11 px-7 rounded-xl bg-gradient-to-r from-[#7c3aed] via-[#4f46e5] to-[#0ea5e9] hover:opacity-95 text-white text-sm font-bold shadow-lg shadow-indigo-500/30 transition-all cursor-pointer disabled:opacity-60 flex-1 sm:flex-none"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Launching...
                    </>
                  ) : (
                    <>
                      Launch Workspace <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              )}
            </div>

            <p className="mt-4 text-center text-[11px] text-slate-400">
              By launching, you agree to our{" "}
              <Link href="/terms" className="text-[#6730e3] font-semibold hover:underline">
                Terms of Service
              </Link>{" "}
              &amp;{" "}
              <Link href="/privacy-policy" className="text-[#6730e3] font-semibold hover:underline">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
