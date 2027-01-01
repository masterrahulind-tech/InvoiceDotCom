export interface PlatformServiceDef {
  key: string;
  label: string;
  category: "CORE" | "RESTAURANT" | "ENTERPRISE";
  description: string;
}

export const PLATFORM_SERVICES: PlatformServiceDef[] = [
  { key: "gst_invoicing", label: "GST Invoicing & E-Way", category: "CORE", description: "Create & share GST invoices, estimates & PDFs" },
  { key: "inventory", label: "Inventory & Barcodes", category: "CORE", description: "Stock tracking, bulk import & barcode labels" },
  { key: "parties_ledger", label: "Parties & Udhaar Ledger", category: "CORE", description: "Customer/vendor ledgers & WhatsApp reminders" },
  { key: "expenses", label: "Expenses & Input GST", category: "CORE", description: "Log business expenses & ITC claims" },
  { key: "gst_reports", label: "GSTR-1 & Profit Reports", category: "CORE", description: "Tax summaries, P&L & exportable reports" },
  { key: "restro_pos", label: "Restaurant Multi-Table POS", category: "RESTAURANT", description: "Table-wise billing, KOT & split payments" },
  { key: "restro_kds", label: "Kitchen Display (KDS)", category: "RESTAURANT", description: "Live station-wise kitchen ticket queue" },
  { key: "restro_tables", label: "Floor & Table Manager", category: "RESTAURANT", description: "Areas, seating & live table transfer" },
  { key: "restro_loyalty", label: "Guest CRM & Loyalty", category: "RESTAURANT", description: "Points, auto-rewards & custom coupons" },
  { key: "restro_nfc", label: "NFC Tap & Google Reviews", category: "RESTAURANT", description: "Smart NFC standees & feedback capture" },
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
  { id: "retail", label: "Retail, Kirana & Supermarket" },
  { id: "pharmacy", label: "Pharmacy & Healthcare" },
  { id: "wholesale", label: "Wholesale & Distribution" },
  { id: "services", label: "Services, Agencies & Freelancers" },
] as const;

export const SUBSCRIPTION_TYPES = [
  { id: "MONTHLY", label: "Monthly Subscription" },
  { id: "YEARLY", label: "Yearly Subscription" },
  { id: "CORE", label: "Core Business Billing" },
  { id: "RESTAURANT_POS", label: "Restaurant POS & KDS" },
  { id: "ENTERPRISE", label: "Enterprise All-in-One" },
] as const;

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

export function resolveTenantServices(opts: {
  planServiceKeys?: string | null;
  customServices?: string | null;
  restrictedServices?: string | null;
  subscriptionStatus?: string | null;
}): {
  activeServices: string[];
  restrictedServices: string[];
  isSuspended: boolean;
} {
  const isSuspended =
    opts.subscriptionStatus === "cancelled" || opts.subscriptionStatus === "past_due";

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
  };
}
