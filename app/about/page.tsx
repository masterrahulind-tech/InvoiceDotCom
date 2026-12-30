import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Globe,
  Mail,
  Phone,
  Receipt,
  ShieldCheck,
  Store,
  Truck,
  Briefcase,
  Layers,
  Zap,
  Lock,
  Printer,
  FileSpreadsheet,
} from "lucide-react";
import { JsonLd } from "@/components/JsonLd";
import {
  SITE_ALTERNATE_NAMES,
  SITE_CONTACT,
  SITE_FULL_NAME,
  SITE_NAME,
  SITE_PARENT_NAME,
  SITE_PARENT_URL,
  SITE_URL,
} from "@/lib/seo";

export const metadata: Metadata = {
  title: "About Us",
  description: `Learn about ${SITE_FULL_NAME}, operated by ${SITE_PARENT_NAME} — our mission, GST billing platform, security standards, and official contact details.`,
  alternates: { canonical: "/about" },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/about`,
    title: `About Us | ${SITE_FULL_NAME}`,
    description: `Meet ${SITE_FULL_NAME} (${SITE_PARENT_NAME}) — modern GST billing, invoicing, inventory, and party ledger software built for Indian businesses.`,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: `About ${SITE_FULL_NAME}`,
      },
    ],
  },
};

const PILLARS = [
  {
    icon: FileSpreadsheet,
    color: "bg-violet-50 text-[#6730e3] border-violet-200",
    title: "GST-First Accuracy",
    desc: "Automatic CGST, SGST, and IGST splits based on state code and place of supply, HSN/SAC readiness, and clean GSTR-1 exports for your CA.",
  },
  {
    icon: Zap,
    color: "bg-amber-50 text-amber-700 border-amber-200",
    title: "Built for Daily Speed",
    desc: "Create invoices in seconds, scan barcodes effortlessly, convert quotations to bills in one click, and share payment reminders over WhatsApp.",
  },
  {
    icon: Lock,
    color: "bg-emerald-50 text-emerald-700 border-emerald-200",
    title: "Security & Isolation",
    desc: "HTTPS/HSTS encryption, bcrypt password hashing, Google OAuth 2.0, HTTP-only sessions, and strict tenant isolation protecting every workspace.",
  },
  {
    icon: Printer,
    color: "bg-blue-50 text-blue-700 border-blue-200",
    title: "Every Counter Ready",
    desc: "From classic A4 and A5 PDF bills to 2-inch and 3-inch thermal POS receipts, IDC adapts smoothly across desktop, tablet, and mobile.",
  },
];

const AUDIENCES = [
  {
    icon: Store,
    title: "Retail & Kirana",
    desc: "Fast barcode checkout, MRP-based billing, thermal receipts, and automatic low-stock alerts.",
  },
  {
    icon: Truck,
    title: "Wholesale & Distribution",
    desc: "B2B GST invoices, e-way bill details, delivery challans, and running party credit ledgers.",
  },
  {
    icon: Briefcase,
    title: "Services & Agencies",
    desc: "Branded estimates, instant quotation-to-invoice conversion, UPI QR payments, and expense tracking.",
  },
  {
    icon: Layers,
    title: "Multi-Branch Teams",
    desc: "Centralized inventory, branch-level reporting, role-based staff access, and cloud sync.",
  },
];

export default function AboutPage() {
  const aboutJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AboutPage",
        "@id": `${SITE_URL}/about#webpage`,
        url: `${SITE_URL}/about`,
        name: `About ${SITE_FULL_NAME}`,
        description: `Company details, mission, and contact information for ${SITE_FULL_NAME}, operated by ${SITE_PARENT_NAME}.`,
        mainEntity: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: SITE_NAME,
        alternateName: SITE_ALTERNATE_NAMES,
        url: SITE_URL,
        email: SITE_CONTACT.email,
        telephone: SITE_CONTACT.phone,
        parentOrganization: {
          "@type": "Organization",
          name: SITE_PARENT_NAME,
          url: SITE_PARENT_URL,
        },
        address: {
          "@type": "PostalAddress",
          streetAddress: "Connaught Place",
          addressLocality: "New Delhi",
          postalCode: "110001",
          addressCountry: "IN",
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "About Us", item: `${SITE_URL}/about` },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-white text-slate-900 flex flex-col font-sans">
      <JsonLd data={aboutJsonLd} />

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2.5 shrink-0">
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#6730e3] to-[#2563eb] flex items-center justify-center shadow-md shadow-indigo-500/20">
              <Receipt className="w-[18px] h-[18px] text-white" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-[17px] font-extrabold text-slate-900 tracking-tight">
                Invoice<span className="font-normal text-[#6730e3]">DotCom</span>
              </span>
              <span className="mt-0.5 text-[9.5px] font-bold uppercase tracking-[0.12em] text-slate-400">
                About IDC
              </span>
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 h-9 px-3 sm:px-3.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Back to Home</span>
              <span className="sm:hidden">Home</span>
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center justify-center h-9 px-3.5 sm:px-4 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white text-xs sm:text-sm font-bold shadow-md shadow-indigo-500/20 hover:opacity-95 transition-opacity"
            >
              Try IDC Free
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Band */}
      <section className="w-full bg-gradient-to-br from-[#0b0e17] via-[#151936] to-[#1e1b4b] text-white border-b border-white/10">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-20">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold uppercase tracking-widest text-indigo-200 mb-4">
            <Building2 className="w-3.5 h-3.5 text-sky-300" />
            About {SITE_FULL_NAME}
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.15] max-w-3xl">
            Simple, GST-Ready Billing Software Built for Indian Businesses
          </h1>
          <p className="mt-4 text-sm sm:text-base lg:text-lg text-slate-300 max-w-2xl leading-relaxed">
            InvoiceDotCom — known simply as <strong className="text-white">IDC</strong> — is operated by{" "}
            <strong className="text-white">{SITE_PARENT_NAME}</strong> to help merchants, wholesalers,
            and growing teams manage GST invoices, real-time inventory, and party ledgers from one fast cloud workspace.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16 space-y-16">
        {/* Story + Key Facts */}
        <section className="flex flex-col lg:flex-row gap-10 lg:gap-14 items-start">
          <div className="w-full lg:flex-1 space-y-5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-50 border border-violet-200 text-[11px] font-bold uppercase tracking-wider text-[#6730e3]">
              Our Mission
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug">
              Replacing cluttered spreadsheets and disconnected bill books with one clean platform
            </h2>
            <p className="text-[15.5px] sm:text-base leading-[1.85] text-slate-600">
              Running a business in India means juggling GST compliance, stock updates, customer credit
              follow-ups, vendor expenses, and CA-ready monthly reports. Too many tools force owners to
              switch between multiple apps or pay for complex software they never fully use.
            </p>
            <p className="text-[15.5px] sm:text-base leading-[1.85] text-slate-600">
              We built <strong className="text-slate-900">InvoiceDotCom (IDC)</strong> — also searched as{" "}
              <strong className="text-slate-900">invoicedot</strong> and{" "}
              <strong className="text-slate-900">invoicedotcom</strong> — to bring billing, inventory,
              digital party passbooks (GAVE/GOT), embedded UPI QR codes, WhatsApp reminders, and GSTR-1
              reporting together in a modern, mobile-friendly workspace backed by {SITE_PARENT_NAME}.
            </p>
            <ul className="pt-2 space-y-2.5 text-sm sm:text-[15px] text-slate-700 font-medium">
              {[
                "100% browser-based — works smoothly on desktop, tablet, and mobile",
                "Clear GST breakdown (CGST / SGST / IGST) with HSN/SAC readiness",
                "One-click WhatsApp invoice sharing and overdue payment reminders",
                "Built-in security: HTTPS, bcrypt hashing, Google OAuth 2.0 & tenant isolation",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Official Company Card */}
          <aside className="w-full lg:w-[360px] lg:shrink-0 rounded-3xl border border-slate-200 bg-slate-50/80 p-6 sm:p-7 space-y-5 shadow-sm">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400 mb-1.5">
                Official Company Details
              </div>
              <h3 className="font-heading text-xl font-extrabold text-slate-900">
                {SITE_FULL_NAME}
              </h3>
              <p className="text-sm text-slate-500 mt-0.5">
                Operated by{" "}
                <a
                  href={SITE_PARENT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#6730e3] font-semibold hover:underline"
                >
                  {SITE_PARENT_NAME}
                </a>
              </p>
            </div>

            <div className="pt-4 border-t border-slate-200/80 space-y-3.5 text-sm">
              <a
                href={`mailto:${SITE_CONTACT.email}`}
                className="flex items-center gap-3 text-slate-700 hover:text-[#6730e3] font-medium break-all"
              >
                <span className="w-9 h-9 rounded-xl bg-violet-50 border border-violet-200/70 flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4 text-[#6730e3]" />
                </span>
                <span>{SITE_CONTACT.email}</span>
              </a>
              <a
                href={SITE_CONTACT.phoneHref}
                className="flex items-center gap-3 text-slate-700 hover:text-emerald-700 font-medium"
              >
                <span className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/70 flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4 text-emerald-600" />
                </span>
                <span>{SITE_CONTACT.phone}</span>
              </a>
              <a
                href={SITE_CONTACT.website}
                className="flex items-center gap-3 text-slate-700 hover:text-blue-700 font-medium"
              >
                <span className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200/70 flex items-center justify-center shrink-0">
                  <Globe className="w-4 h-4 text-blue-600" />
                </span>
                <span>{SITE_CONTACT.websiteLabel}</span>
              </a>
            </div>

            <div className="pt-4 border-t border-slate-200/80 flex flex-wrap gap-2 text-xs font-semibold">
              <Link href="/privacy-policy" className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-[#6730e3]">
                Privacy
              </Link>
              <Link href="/terms" className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-[#6730e3]">
                Terms
              </Link>
              <Link href="/security" className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-[#6730e3]">
                Security
              </Link>
              <Link href="/refund-policy" className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-[#6730e3]">
                Refunds
              </Link>
            </div>
          </aside>
        </section>

        {/* Core Pillars */}
        <section>
          <div className="max-w-2xl mb-8">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-[11px] font-bold uppercase tracking-wider text-indigo-700 mb-3">
              <ShieldCheck className="w-3.5 h-3.5" /> What Drives IDC
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Built Around Four Core Principles
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 hover:shadow-lg hover:border-indigo-200 transition-all"
                >
                  <div className={`w-11 h-11 rounded-xl border flex items-center justify-center mb-4 ${pillar.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-heading text-base font-extrabold text-slate-900 mb-2">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{pillar.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Who We Serve */}
        <section>
          <div className="max-w-2xl mb-8">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold uppercase tracking-wider text-emerald-700 mb-3">
              Who We Serve
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Designed for Every Stage of Business
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {AUDIENCES.map((aud) => {
              const Icon = aud.icon;
              return (
                <div
                  key={aud.title}
                  className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-6 hover:bg-white hover:shadow-md transition-all"
                >
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#6730e3] to-[#2563eb] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-heading text-base font-extrabold text-slate-900 mb-1">
                      {aud.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{aud.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="rounded-3xl bg-gradient-to-br from-[#0b0e17] via-[#171b36] to-[#1e1b4b] p-7 sm:p-10 text-white flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/10 text-[10px] font-bold uppercase tracking-wider text-indigo-200 mb-3">
              Start Free Today
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight">
              Ready to modernize your GST billing with IDC?
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-300 leading-relaxed">
              Create your free workspace in under a minute and generate your first GST invoice today.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/signup"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-sm font-bold shadow-lg transition-colors"
            >
              Get Started Free <ArrowRight className="w-4 h-4 text-[#6730e3]" />
            </Link>
            <Link
              href="/#contact"
              className="inline-flex items-center justify-center px-6 py-3 rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 text-white text-sm font-semibold transition-colors"
            >
              Contact Support
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full bg-slate-50 border-t border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            © 2026 {SITE_FULL_NAME} · {SITE_PARENT_NAME}. All rights reserved.
          </span>
          <div className="flex flex-wrap items-center justify-center gap-5 font-semibold">
            <Link href="/" className="hover:text-slate-900">Home</Link>
            <Link href="/resources" className="hover:text-slate-900">Resources</Link>
            <Link href="/privacy-policy" className="hover:text-slate-900">Privacy</Link>
            <Link href="/terms" className="hover:text-slate-900">Terms</Link>
            <Link href="/security" className="hover:text-slate-900">Security</Link>
            <Link href="/refund-policy" className="hover:text-slate-900">Refunds</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
