import type { VerticalModuleManifest } from "../types";

export const restaurantManifest: VerticalModuleManifest = {
  id: "restaurant",
  suiteName: "IDC Restaurant OS",
  routePrefix: "/restaurant",
  primaryAction: {
    label: "Open POS",
    href: "/restaurant/pos",
  },
  adminRoute: "/admin/pos-sales",
  nav: [
    { name: "Home", href: "/dashboard", iconKey: "dashboard" },
    { name: "POS", href: "/restaurant/pos", iconKey: "pos" },
    { name: "Kitchen", href: "/restaurant/kds", iconKey: "kds" },
    { name: "Menu", href: "/restaurant/menu", iconKey: "menu" },
    { name: "Growth", href: "/restaurant/growth", iconKey: "loyalty" },
    { name: "Reports", href: "/restaurant/reports", iconKey: "reports" },
    { name: "Payments", href: "/settings/payment", iconKey: "transactions" },
    { name: "Outlet", href: "/restaurant/outlet", iconKey: "settings" },
  ],
};
