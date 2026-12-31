export type VerticalIconKey =
  | "dashboard"
  | "pos"
  | "tables"
  | "kds"
  | "menu"
  | "loyalty"
  | "reviews"
  | "nfc"
  | "reports"
  | "staff"
  | "properties"
  | "parties"
  | "inventory"
  | "invoices"
  | "expenses"
  | "transactions"
  | "commissions"
  | "settings";

export interface VerticalNavItem {
  name: string;
  href: string;
  iconKey: VerticalIconKey;
}

export interface VerticalModuleManifest {
  /** Matches BusinessProfile.vertical in Prisma */
  id: string;
  /** Human-readable suite name */
  suiteName: string;
  /** Route prefix protected by proxy.ts */
  routePrefix: string;
  /** Primary action button in header */
  primaryAction: {
    label: string;
    href: string;
  };
  /** Navigation items rendered in AppLayout */
  nav: VerticalNavItem[];
  /** Super Admin analytics route (when dedicated) */
  adminRoute?: string;
}
