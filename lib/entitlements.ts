export interface PlatformServiceDef {
  key: string;
  label: string;
  category: "CORE" | "RESTAURANT" | "ENTERPRISE";
  description: string;
  verticals?: string[]; // undefined = available for all business categories
}

export const PLATFORM_SERVICES: PlatformServiceDef[] = [
  { key: "gst_invoicing", label: "GST Invoicing & E-Way", category: "CORE", description: "Create & share GST invoices, estimates & PDFs" },
  { key: "inventory", label: "Inventory & Barcodes", category: "CORE", description: "Stock tracking, bulk import & barcode labels", verticals: ["retail", "wholesale", "pharmacy", "other"] },
  { key: "parties_ledger", label: "Parties & Udhaar Ledger", category: "CORE", description: "Customer/vendor ledgers & WhatsApp reminders" },
  { key: "expenses", label: "Expenses & Input GST", category: "CORE", description: "Log business expenses & ITC claims" },
  { key: "gst_reports", label: "GSTR-1 & Profit Reports", category: "CORE", description: "Tax summaries, P&L & exportable reports" },
  { key: "restro_pos", label: "Restaurant Multi-Table POS", category: "RESTAURANT", description: "Table-wise billing, KOT & split payments", verticals: ["restaurant"] },
  { key: "restro_kds", label: "Kitchen Display (KDS)", category: "RESTAURANT", description: "Live station-wise kitchen ticket queue", verticals: ["restaurant"] },
  { key: "restro_tables", label: "Floor & Table Manager", category: "RESTAURANT", description: "Areas, seating & live table transfer", verticals: ["restaurant"] },
  { key: "restro_loyalty", label: "Guest CRM & Loyalty", category: "RESTAURANT", description: "Points, auto-rewards & custom coupons", verticals: ["restaurant"] },
  { key: "restro_nfc", label: "NFC Tap & Google Reviews", category: "RESTAURANT", description: "Smart NFC standees & feedback capture", verticals: ["restaurant"] },
  { key: "multi_branch", label: "Multi-Branch & Staff RBAC", category: "ENTERPRISE", description: "Multiple outlets & role-based staff access" },
  { key: "desktop_app", label: "Windows Desktop & Thermal Print", category: "ENTERPRISE", description: "Silent Windows ESC/POS & desktop client" },
  { key: "multi_upi_qr", label: "Multi-UPI, QR & Bank Terminals", category: "CORE", description: "Multiple UPI IDs, live invoice QR & payment terminals" },
  { key: "team_branches", label: "Team Roles & Branch Locations", category: "CORE", description: "Staff permissions, branch locations & outlet access" },
  { key: "realtime_live", label: "Neon Realtime Live Sync", category: "ENTERPRISE", description: "Instant live feed & real-time DB sync across counters" },
];

export const ALL_SERVICE_KEYS = PLATFORM_SERVICES.map((s) => s.key);

export const BUSINESS_CATEGORIES = [
  { id: "ALL", label: "All Business Categories" },
  { id: "restaurant", label: "Restaurant, Cafe & Cloud Kitchen" },
  { id: "realestate", label: "Real Estate & Property OS" },
  { id: "retail", label: "Retail, Kirana & Supermarket" },
  { id: "pharmacy", label: "Pharmacy & Medical Stores" },
  { id: "wholesale", label: "Wholesale & Distribution" },
  { id: "services", label: "Services, Agencies & Freelancers" },
  { id: "healthcare", label: "Healthcare & Clinics" },
  { id: "logistics", label: "Logistics & Transport" },
  { id: "education", label: "Education, Schools & Coaching" },
  { id: "other", label: "Other Businesses" },
] as const;

export const CATEGORY_DEFAULT_SERVICES: Record<string, string[]> = {
  ALL: ALL_SERVICE_KEYS,
  restaurant: [
    "gst_invoicing",
    "restro_pos",
    "restro_kds",
    "restro_tables",
    "restro_loyalty",
    "restro_nfc",
    "expenses",
    "gst_reports",
    "multi_upi_qr",
    "team_branches",
    "multi_branch",
    "desktop_app",
  ],
  realestate: [
    "gst_invoicing",
    "parties_ledger",
    "expenses",
    "gst_reports",
    "multi_upi_qr",
    "team_branches",
    "multi_branch",
  ],
  retail: [
    "gst_invoicing",
    "inventory",
    "parties_ledger",
    "expenses",
    "gst_reports",
    "multi_upi_qr",
    "team_branches",
    "desktop_app",
  ],
  wholesale: [
    "gst_invoicing",
    "inventory",
    "parties_ledger",
    "expenses",
    "gst_reports",
    "multi_upi_qr",
    "team_branches",
    "multi_branch",
  ],
  pharmacy: [
    "gst_invoicing",
    "inventory",
    "parties_ledger",
    "expenses",
    "gst_reports",
    "multi_upi_qr",
    "team_branches",
  ],
  services: [
    "gst_invoicing",
    "parties_ledger",
    "expenses",
    "gst_reports",
    "multi_upi_qr",
    "team_branches",
  ],
  healthcare: [
    "gst_invoicing",
    "parties_ledger",
    "expenses",
    "gst_reports",
    "multi_upi_qr",
    "team_branches",
  ],
  logistics: [
    "gst_invoicing",
    "parties_ledger",
    "expenses",
    "gst_reports",
    "multi_upi_qr",
    "team_branches",
  ],
  education: [
    "gst_invoicing",
    "parties_ledger",
    "expenses",
    "gst_reports",
    "multi_upi_qr",
    "team_branches",
  ],
  other: [
    "gst_invoicing",
    "inventory",
    "parties_ledger",
    "expenses",
    "gst_reports",
    "multi_upi_qr",
    "team_branches",
  ],
};

export const CATEGORY_DEFAULT_SUB_TYPE: Record<string, string> = {
  ALL: "CORE",
  restaurant: "RESTAURANT_POS",
  realestate: "CORE",
  retail: "CORE",
  wholesale: "ENTERPRISE",
  pharmacy: "CORE",
  services: "CORE",
  healthcare: "CORE",
  logistics: "CORE",
  education: "CORE",
  other: "CORE",
};

export const SUBSCRIPTION_TYPES = [
  { id: "MONTHLY", label: "1 Month Subscription" },
  { id: "QUARTERLY", label: "3 Months Subscription" },
  { id: "HALF_YEARLY", label: "6 Months Subscription" },
  { id: "YEARLY", label: "1 Year Subscription" },
  { id: "CORE", label: "Core Business Billing" },
  { id: "RESTAURANT_POS", label: "Restaurant POS & KDS" },
  { id: "ENTERPRISE", label: "Enterprise All-in-One" },
] as const;

export const PLAN_DURATION_OPTIONS = [
  { days: 30, label: "1 Month (30 Days)" },
  { days: 90, label: "3 Months (90 Days)" },
  { days: 180, label: "6 Months (180 Days)" },
  { days: 365, label: "1 Year (365 Days)" },
] as const;

export function getServicesForCategories(categories: string[]): PlatformServiceDef[] {
  if (categories.length === 0 || categories.includes("ALL")) {
    return PLATFORM_SERVICES;
  }
  const normalized = categories.map((c) => normalizeBusinessCategory(c));
  return PLATFORM_SERVICES.filter(
    (s) => !s.verticals || s.verticals.some((v) => normalized.includes(v))
  );
}

export function getServicesForVertical(vertical: string | null | undefined): PlatformServiceDef[] {
  return getServicesForCategories([normalizeBusinessCategory(vertical)]);
}

export function resolveTenantQuotas(opts: {
  planInvoiceLimitMonthly?: number | null;
  planInvoiceLimitYearly?: number | null;
  planMaxUsers?: number | null;
  planMaxUpiMethods?: number | null;
  customInvoiceLimitMonthly?: number | null;
  customInvoiceLimitYearly?: number | null;
  customMaxUsers?: number | null;
  customMaxUpiMethods?: number | null;
}) {
  return {
    invoiceLimitMonthly:
      opts.customInvoiceLimitMonthly ?? opts.planInvoiceLimitMonthly ?? 0,
    invoiceLimitYearly:
      opts.customInvoiceLimitYearly ?? opts.planInvoiceLimitYearly ?? 0,
    maxUsers: opts.customMaxUsers ?? opts.planMaxUsers ?? 0,
    maxUpiMethods: opts.customMaxUpiMethods ?? opts.planMaxUpiMethods ?? 1,
  };
}

export function parseJsonKeyList(raw: string | null | undefined, fallback: string[] = []): string[] {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : fallback;
  } catch {
    return fallback;
  }
}

export const FREE_TRIAL_DAYS = 30;

export function normalizeBusinessCategory(vertical: string | null | undefined): string {
  const v = (vertical || "other").toLowerCase().trim();
  if (v === "real_estate" || v === "real-estate") return "realestate";
  if (v === "freelance") return "services";
  if (v === "school") return "education";
  return v;
}

export function parseBusinessCategories(raw: string | null | undefined): string[] {
  if (!raw || !raw.trim()) return ["ALL"];
  const parts = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0 || parts.includes("ALL")) return ["ALL"];
  return parts.map((p) => normalizeBusinessCategory(p));
}

export function planMatchesCategory(
  planCategory: string | null | undefined,
  vertical: string | null | undefined
): boolean {
  const cats = parseBusinessCategories(planCategory);
  if (cats.includes("ALL")) return true;
  const target = normalizeBusinessCategory(vertical);
  return cats.includes(target);
}

export function resolveTenantServices(opts: {
  planServiceKeys?: string | null;
  customServices?: string | null;
  restrictedServices?: string | null;
  subscriptionStatus?: string | null;
  isFreePlan?: boolean;
  trialEndsAt?: Date | string | null;
  now?: Date;
}): {
  activeServices: string[];
  restrictedServices: string[];
  isSuspended: boolean;
  isTrialExpired: boolean;
} {
  const now = opts.now || new Date();
  const trialEndDate = opts.trialEndsAt ? new Date(opts.trialEndsAt) : null;
  const isPeriodExpired = Boolean(
    trialEndDate && !Number.isNaN(trialEndDate.getTime()) && now > trialEndDate
  );
  const isTrialExpired = Boolean(opts.isFreePlan && isPeriodExpired);

  const isSuspended =
    isPeriodExpired ||
    opts.subscriptionStatus === "cancelled" ||
    opts.subscriptionStatus === "past_due";

  // If plan has no explicit serviceKeys configured yet, default to all services active
  const parsedPlan = parseJsonKeyList(opts.planServiceKeys, []);
  const baseKeys = parsedPlan.length > 0 ? parsedPlan : ALL_SERVICE_KEYS;

  const customKeys = parseJsonKeyList(opts.customServices, []);
  const restrictedKeys = new Set(parseJsonKeyList(opts.restrictedServices, []));

  if (isSuspended) {
    return {
      activeServices: [],
      restrictedServices: ALL_SERVICE_KEYS,
      isSuspended: true,
      isTrialExpired,
    };
  }

  const merged = new Set([...baseKeys, ...customKeys]);
  for (const r of restrictedKeys) {
    merged.delete(r);
  }

  return {
    activeServices: Array.from(merged),
    restrictedServices: Array.from(restrictedKeys),
    isSuspended: false,
    isTrialExpired: false,
  };
}
