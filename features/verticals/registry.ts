import type { VerticalModuleManifest, VerticalNavItem } from "./types";
import { restaurantManifest } from "./restaurant/manifest";

const DEFAULT_NAV: VerticalNavItem[] = [
  { name: "Dashboard", href: "/dashboard", iconKey: "dashboard" },
  { name: "Parties & Ledger", href: "/parties", iconKey: "parties" },
  { name: "Inventory", href: "/inventory", iconKey: "inventory" },
  { name: "Invoices", href: "/invoices", iconKey: "invoices" },
  { name: "Expenses", href: "/expenses", iconKey: "expenses" },
  { name: "Reports", href: "/reports", iconKey: "reports" },
  { name: "Settings", href: "/settings", iconKey: "settings" },
];

const REALESTATE_MANIFEST: VerticalModuleManifest = {
  id: "realestate",
  suiteName: "IDC Real Estate Suite",
  routePrefix: "/properties",
  primaryAction: { label: "New Invoice", href: "/invoices/new?clear=true" },
  nav: [
    { name: "Dashboard", href: "/dashboard", iconKey: "dashboard" },
    { name: "Properties", href: "/properties", iconKey: "properties" },
    { name: "Leads & Customers", href: "/parties", iconKey: "parties" },
    { name: "Inventory", href: "/inventory", iconKey: "inventory" },
    { name: "Invoices", href: "/invoices", iconKey: "invoices" },
    { name: "Expenses", href: "/expenses", iconKey: "expenses" },
    { name: "Transactions", href: "/transactions", iconKey: "transactions" },
    { name: "Commissions", href: "/commissions", iconKey: "commissions" },
    { name: "Reports", href: "/reports", iconKey: "reports" },
    { name: "Settings", href: "/settings", iconKey: "settings" },
  ],
};

/**
 * Central registry for all business category modules.
 * Add new verticals (retail, printing, healthcare, etc.) here as they are built.
 */
export const VERTICAL_MODULES: Record<string, VerticalModuleManifest> = {
  restaurant: restaurantManifest,
  realestate: REALESTATE_MANIFEST,
};

export function getVerticalManifest(vertical: string): VerticalModuleManifest | null {
  return VERTICAL_MODULES[vertical] ?? null;
}

export function getVerticalNav(vertical: string): VerticalNavItem[] {
  return VERTICAL_MODULES[vertical]?.nav ?? DEFAULT_NAV;
}
