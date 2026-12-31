export interface VerticalNavItem {
  name: string;
  href: string;
  iconKey:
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
}

export function getVerticalNav(vertical: string): VerticalNavItem[] {
  if (vertical === "restaurant") {
    return [
      { name: "Home", href: "/dashboard", iconKey: "dashboard" },
      { name: "POS", href: "/restaurant/pos", iconKey: "pos" },
      { name: "Kitchen", href: "/restaurant/kds", iconKey: "kds" },
      { name: "Menu", href: "/restaurant/menu", iconKey: "menu" },
      { name: "Growth", href: "/restaurant/growth", iconKey: "loyalty" },
      { name: "Reports", href: "/restaurant/reports", iconKey: "reports" },
      { name: "Outlet", href: "/restaurant/outlet", iconKey: "settings" },
    ];
  }

  if (vertical === "realestate") {
    return [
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
    ];
  }

  return [
    { name: "Dashboard", href: "/dashboard", iconKey: "dashboard" },
    { name: "Parties & Ledger", href: "/parties", iconKey: "parties" },
    { name: "Inventory", href: "/inventory", iconKey: "inventory" },
    { name: "Invoices", href: "/invoices", iconKey: "invoices" },
    { name: "Expenses", href: "/expenses", iconKey: "expenses" },
    { name: "Reports", href: "/reports", iconKey: "reports" },
    { name: "Settings", href: "/settings", iconKey: "settings" },
  ];
}
