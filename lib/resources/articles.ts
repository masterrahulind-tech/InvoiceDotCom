export interface ArticleSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  tip?: string;
}

export interface ResourceArticle {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  tone: "violet" | "emerald" | "blue";
  date: string;
  readTime: string;
  author: string;
  authorRole: string;
  authorInitials: string;
  coverImage: string;
  keyTakeaways: string[];
  sections: ArticleSection[];
}

export const RESOURCE_ARTICLES: ResourceArticle[] = [
  {
    slug: "gst-e-invoicing-small-businesses",
    title: "Understanding GST E-Invoicing for Small Businesses",
    excerpt:
      "Learn the latest e-invoicing thresholds, HSN Table 12 rules, and how to automate monthly filings with InvoiceDotCom (IDC).",
    category: "GST Guide",
    tone: "violet",
    date: "Jul 15, 2026",
    readTime: "5 min read",
    author: "Tax Desk",
    authorRole: "IDC Compliance Team",
    authorInitials: "CA",
    coverImage: "/assets/blog/1.jpg",
    keyTakeaways: [
      "E-invoicing applies automatically once your aggregate annual turnover crosses the government-notified threshold in any financial year since 2017–18.",
      "Every B2B invoice requires clean HSN/SAC codes, accurate Place of Supply state codes, and buyer GSTIN validation before reporting.",
      "Using InvoiceDotCom (IDC) auto-splits CGST/SGST vs IGST and generates CA-ready GSTR-1 Table 4A & Table 12 JSON exports in one click.",
    ],
    sections: [
      {
        heading: "What GST E-Invoicing Actually Means",
        paragraphs: [
          "E-invoicing does not mean typing invoices manually on a government portal. Instead, you keep generating your regular GST bills inside your billing software such as InvoiceDotCom (IDC), and the structured invoice data is validated electronically to produce a unique Invoice Reference Number (IRN) and signed QR code.",
          "For small and growing businesses, the biggest benefit is fewer reconciliation errors. When B2B invoices follow a uniform digital format, GSTR-1 reporting and customer Input Tax Credit (ITC) claims line up smoothly.",
        ],
      },
      {
        heading: "Core Fields You Should Never Skip",
        paragraphs: [
          "Most filing rejections happen because a single mandatory invoice field is missing or formatted incorrectly. Before sharing a tax invoice with a GST-registered buyer, verify the following details:",
        ],
        bullets: [
          "Supplier and buyer GSTIN (15-character alphanumeric code with matching state prefix)",
          "Unique sequential invoice number (max 16 characters, consistent per financial year)",
          "HSN/SAC code for every line item alongside quantity, unit, taxable value, and GST rate",
          "Place of Supply state code to determine intra-state (CGST + SGST) vs inter-state (IGST)",
          "Clear payment terms, bank details, and dynamic UPI QR for faster reconciliation",
        ],
      },
      {
        heading: "HSN Table 12 Summary Made Simple",
        paragraphs: [
          "At the end of every return period, businesses must report item sales summarized by HSN/SAC code. Preparing this manually in spreadsheets often introduces rounding mismatches.",
          "Inside IDC, every saved invoice automatically feeds your GSTR-1 summary — breaking down total quantity, taxable value, CGST, SGST, IGST, and net ITC offset so your Chartered Accountant can file faster.",
        ],
        tip: "Set default HSN codes and tax rates once inside your IDC Inventory catalog so staff never have to type tax codes manually during rush hours.",
      },
      {
        heading: "A Practical Monthly Filing Checklist",
        paragraphs: [
          "Stay stress-free before the 11th of every month by following a quick 3-step routine inside IDC:",
        ],
        bullets: [
          "Review all draft or pending invoices and verify buyer GSTINs for B2B transactions.",
          "Log vendor bills inside Expenses & ITC so eligible Input Tax Credit offsets your liability.",
          "Download the GSTR-1 summary JSON from Reports → GST and share it directly with your CA.",
        ],
      },
    ],
  },
  {
    slug: "speed-up-invoice-payment-cycles",
    title: "5 Ways to Speed Up Invoice Payment Cycles",
    excerpt:
      "Proven credit recovery strategies, UPI QR embeds, and WhatsApp reminder habits to reduce overdue bills and boost cash flow.",
    category: "Finance",
    tone: "emerald",
    date: "Jul 10, 2026",
    readTime: "4 min read",
    author: "Growth Team",
    authorRole: "IDC Finance Desk",
    authorInitials: "FI",
    coverImage: "/assets/blog/2.jpg",
    keyTakeaways: [
      "Invoices containing a scannable UPI QR code get paid noticeably faster than plain PDF bills listing only bank account numbers.",
      "Automated WhatsApp reminders sent politely before and right after the due date recover receivables without awkward phone calls.",
      "Tracking customer credit limits inside a running party passbook prevents overdue balances from quietly compounding.",
    ],
    sections: [
      {
        heading: "1. Embed a Scannable UPI QR Code on Every Bill",
        paragraphs: [
          "Friction is the #1 enemy of fast collections. When customers have to copy a 16-digit bank account number and IFSC code manually, payments get postponed until 'tomorrow.'",
          "With InvoiceDotCom (IDC), your UPI QR code and bank details print automatically right on every A4, A5, and thermal invoice — letting customers scan and pay in under 10 seconds.",
        ],
      },
      {
        heading: "2. Send Invoices Immediately While Value Is Fresh",
        paragraphs: [
          "Batching invoices at the end of the week delays your entire payment cycle by 5–7 days automatically. Issue the bill right at delivery or job completion and share the live link on WhatsApp before your customer even leaves the counter.",
        ],
      },
      {
        heading: "3. Set Polite, Predictable Payment Reminders",
        paragraphs: [
          "Most late payments come from simple forgetfulness rather than intent. A disciplined reminder cadence keeps your business top-of-mind without hurting customer relationships:",
        ],
        bullets: [
          "3 days before due date: Friendly courtesy reminder with the invoice link and UPI ID",
          "On due date: Short summary of the exact balance payable",
          "5 days overdue: Polite follow-up from the IDC Party Ledger with one-click WhatsApp message",
        ],
        tip: "Keep payment terms crystal clear on the bill (for example: 'Due within 15 days') instead of vague phrases like 'Due upon receipt.'",
      },
      {
        heading: "4. Offer Partial Payments & Track Running Balances",
        paragraphs: [
          "For larger B2B orders, waiting for 100% settlement can choke working capital. Record partial UPI or bank transfers right against the invoice so your IDC ledger always displays the exact pending amount (`GAVE` vs `GOT`) transparently for both sides.",
        ],
      },
      {
        heading: "5. Monitor Overdue Ageing Weekly",
        paragraphs: [
          "Spend 10 minutes every Monday filtering your IDC Invoices view by Pending and Partially Paid. Catching a slipping account at day 7 is dramatically easier than chasing it at day 60.",
        ],
      },
    ],
  },
  {
    slug: "inventory-management-best-practices",
    title: "Inventory Management Best Practices",
    excerpt:
      "Essential barcode tracking, reorder threshold alerts, and stock control tactics to eliminate deadstock and protect margins.",
    category: "Inventory",
    tone: "blue",
    date: "Jul 05, 2026",
    readTime: "6 min read",
    author: "Ops Playbook",
    authorRole: "IDC Retail Systems",
    authorInitials: "OP",
    coverImage: "/assets/blog/3.jpg",
    keyTakeaways: [
      "Tying stock directly to invoice generation eliminates double-entry and prevents overselling fast-moving SKUs.",
      "Setting realistic low-stock reorder thresholds protects both cash flow (less deadstock) and customer trust (fewer stockouts).",
      "Barcode labeling and camera/USB scanning dramatically speed up checkout while cutting manual SKU lookup mistakes.",
    ],
    sections: [
      {
        heading: "Sync Every Invoice Directly With Stock Levels",
        paragraphs: [
          "The fastest way for inventory counts to drift out of sync is maintaining billing in one tool and stock counts in a separate notebook or Excel sheet. Whenever a sale is saved inside InvoiceDotCom (IDC), stock quantities update automatically.",
          "That means anyone on your team can instantly verify how many units remain in stock — whether they are at the billing counter, in the warehouse, or on the road.",
        ],
      },
      {
        heading: "Use ABC Prioritization to Curb Deadstock",
        paragraphs: [
          "Not every product deserves equal shelf space or reorder capital. Group your catalog into three simple buckets:",
        ],
        bullets: [
          "Class A (Fast movers): High revenue share — keep tight reorder alerts so they never go out of stock.",
          "Class B (Steady items): Moderate turnover — reorder on a predictable bi-weekly or monthly cycle.",
          "Class C (Slow movers): Low margin or seasonal — discount bundles early before cash gets trapped in deadstock.",
        ],
      },
      {
        heading: "Standardize SKUs & Print Barcode Labels",
        paragraphs: [
          "Clean SKU naming makes searching, auditing, and reordering effortless. Pair each product with a printable barcode label directly from your IDC Inventory table so cashiers can scan items in under a second using a USB scanner or phone camera.",
        ],
        tip: "Set your low-stock threshold slightly above your supplier lead time multiplied by average daily sales — that buffer absorbs delivery delays automatically.",
      },
      {
        heading: "Audit High-Value Items Monthly",
        paragraphs: [
          "Rather than shutting down the shop once a year for an exhausting full count, run quick 15-minute cycle counts on your top 20 high-value items every month. You will catch shrinkage, damaged units, and entry slips while they are still small.",
        ],
      },
    ],
  },
];

export function getArticleBySlug(slug: string): ResourceArticle | undefined {
  return RESOURCE_ARTICLES.find((a) => a.slug === slug);
}

export function getRelatedArticles(currentSlug: string): ResourceArticle[] {
  return RESOURCE_ARTICLES.filter((a) => a.slug !== currentSlug);
}
