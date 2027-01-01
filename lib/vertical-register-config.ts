export interface VerticalRegisterConfig {
  slug: string;
  verticalId: string;
  title: string;
  badge: string;
  subtitle: string;
  businessNameLabel: string;
  businessNamePlaceholder: string;
  highlights: string[];
}

export const VERTICAL_REGISTER_MAP: Record<string, VerticalRegisterConfig> = {
  realestate: {
    slug: "realestate",
    verticalId: "realestate",
    title: "Real Estate & Property OS",
    badge: "Direct Real Estate Registration",
    subtitle: "Launch your property listings, rent/booking GST invoicing, transactions ledger, and broker commissions in 60 seconds.",
    businessNameLabel: "Agency / Developer Name *",
    businessNamePlaceholder: "e.g. Inducore Realty",
    highlights: [
      "Property & Unit Listings Catalog",
      "Rent, Booking & GST Invoices + UPI QR",
      "Cashflow Transactions & Broker Commissions",
    ],
  },
  retail: {
    slug: "retail",
    verticalId: "retail",
    title: "Retail & Supermarket Billing",
    badge: "Direct Retail Registration",
    subtitle: "Start fast barcode billing, stock tracking, UPI QR checkout, and GSTR-1 reports for your store.",
    businessNameLabel: "Store / Shop Name *",
    businessNamePlaceholder: "e.g. Metro Mart",
    highlights: [
      "Barcode & Thermal POS Billing",
      "Real-Time Stock & Low-Stock Alerts",
      "Customer Udhaar Ledger & WhatsApp Reminders",
    ],
  },
  wholesale: {
    slug: "wholesale",
    verticalId: "wholesale",
    title: "Wholesale & Distribution Suite",
    badge: "Direct Wholesale Registration",
    subtitle: "Manage B2B GST invoices, e-way bills, bulk orders, and party passbooks in one unified workspace.",
    businessNameLabel: "Company / Agency Name *",
    businessNamePlaceholder: "e.g. Sindhura Traders",
    highlights: [
      "B2B GST Invoices & E-Way Bills",
      "Party-Wise Credit & Payment Passbooks",
      "Bulk SKU Stock & GSTR-1 Filing",
    ],
  },
  pharmacy: {
    slug: "pharmacy",
    verticalId: "pharmacy",
    title: "Pharmacy & Healthcare Billing",
    badge: "Direct Pharmacy Registration",
    subtitle: "Fast medical billing with batch/expiry tracking, GST slabs, and instant UPI receipts.",
    businessNameLabel: "Pharmacy / Clinic Name *",
    businessNamePlaceholder: "e.g. Apollo Care Pharmacy",
    highlights: [
      "Fast Counter Billing & UPI QR",
      "Medicine Stock & Reorder Alerts",
      "Supplier Bills & Input Tax Credit",
    ],
  },
  services: {
    slug: "services",
    verticalId: "services",
    title: "Services, Agencies & Freelancers",
    badge: "Direct Services Registration",
    subtitle: "Send professional GST/SAC invoices, quotations, and payment links with automatic client ledgers.",
    businessNameLabel: "Agency / Studio Name *",
    businessNamePlaceholder: "e.g. Savera Graphics",
    highlights: [
      "SAC Service Invoices & Quotations",
      "Client Ledger & Payment Reminders",
      "Expense Tracking & Net Profit Reports",
    ],
  },
  healthcare: {
    slug: "healthcare",
    verticalId: "healthcare",
    title: "Healthcare & Clinic Suite",
    badge: "Direct Healthcare Registration",
    subtitle: "Patient billing, lab/consultation invoices, expense tracking, and GST compliance.",
    businessNameLabel: "Clinic / Hospital Name *",
    businessNamePlaceholder: "e.g. LifeCare Diagnostics",
    highlights: [
      "Consultation & Lab Test Billing",
      "Patient Records & Payment History",
      "Multi-Counter UPI & Bank Settlements",
    ],
  },
  logistics: {
    slug: "logistics",
    verticalId: "logistics",
    title: "Logistics & Transport Billing",
    badge: "Direct Logistics Registration",
    subtitle: "Vehicle-wise freight invoices, e-way bill numbers, party ledgers, and expense tracking.",
    businessNameLabel: "Transport / Fleet Name *",
    businessNamePlaceholder: "e.g. Bharat Freight Lines",
    highlights: [
      "Freight & LR GST Invoicing",
      "Fleet Expense & Fuel Tracking",
      "Client Credit Passbook & Reports",
    ],
  },
  education: {
    slug: "education",
    verticalId: "school",
    title: "School & Coaching Fee Suite",
    badge: "Direct Education Registration",
    subtitle: "Fee receipts, student/parent ledgers, UPI QR collection, and annual accounting.",
    businessNameLabel: "Institute / School Name *",
    businessNamePlaceholder: "e.g. Bright Future Academy",
    highlights: [
      "Instant Fee Receipts & UPI QR",
      "Student / Parent Payment Ledger",
      "Staff & Expense Management",
    ],
  },
};

export function getVerticalRegisterConfig(slug: string): VerticalRegisterConfig | null {
  const key = slug.toLowerCase().trim();
  if (key === "real_estate" || key === "real-estate") return VERTICAL_REGISTER_MAP.realestate;
  if (key === "freelance") return VERTICAL_REGISTER_MAP.services;
  if (key === "school") return VERTICAL_REGISTER_MAP.education;
  return VERTICAL_REGISTER_MAP[key] || null;
}
