import Link from "next/link";
import { ArrowLeft, Mail, Phone, Globe, Receipt, ShieldCheck } from "lucide-react";
import {
  SITE_CONTACT,
  SITE_FULL_NAME,
  SITE_PARENT_NAME,
  SITE_PARENT_URL,
} from "@/lib/seo";

const POLICY_NAV = [
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
  { href: "/security", label: "Security & Data Protection" },
  { href: "/refund-policy", label: "Refund & Cancellation" },
];

export function LegalPageShell({
  title,
  badge,
  subtitle,
  lastUpdated,
  activePath,
  children,
}: {
  title: string;
  badge: string;
  subtitle: string;
  lastUpdated: string;
  activePath: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen w-full overflow-x-clip bg-white text-slate-900 flex flex-col font-sans">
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
                IDC Legal Center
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
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold uppercase tracking-widest text-indigo-200 mb-4">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
            {badge}
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight max-w-3xl">
            {title}
          </h1>
          <p className="mt-3 text-sm sm:text-base lg:text-lg text-slate-300 max-w-2xl leading-relaxed">
            {subtitle}
          </p>
          <p className="mt-5 text-xs font-semibold text-indigo-200/90">
            Last updated: {lastUpdated} · Applies to {SITE_FULL_NAME} ({SITE_CONTACT.websiteLabel})
          </p>
        </div>
      </section>

      {/* Policy Navigation Tabs */}
      <div className="w-full bg-slate-50 border-b border-slate-200">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <nav className="flex items-center gap-2 py-3 overflow-x-auto">
            {POLICY_NAV.map((item) => {
              const active = item.href === activePath;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all border ${
                    active
                      ? "bg-white text-[#6730e3] border-indigo-200 shadow-xs"
                      : "bg-transparent text-slate-600 border-transparent hover:bg-white/70 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14">
        <div className="flex flex-col lg:flex-row gap-10 lg:gap-14 items-start w-full">
          <article className="w-full lg:flex-1 min-w-0 space-y-8 text-[15.5px] leading-[1.85] text-slate-700 [&_h2]:font-heading [&_h2]:text-xl [&_h2]:sm:text-2xl [&_h2]:font-extrabold [&_h2]:text-slate-900 [&_h2]:tracking-tight [&_h2]:mb-3 [&_h2]:mt-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_strong]:text-slate-900 [&_a]:text-[#6730e3] [&_a]:font-semibold [&_a]:hover:underline">
            {children}
          </article>

          {/* Official Contact Card */}
          <aside className="w-full lg:w-[320px] lg:shrink-0 lg:sticky lg:top-24 space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-6">
              <div className="text-xs font-extrabold uppercase tracking-widest text-slate-500 mb-3">
                Official Contact Details
              </div>
              <p className="text-sm font-bold text-slate-900">
                {SITE_FULL_NAME}
              </p>
              <p className="text-xs text-slate-500 mb-4">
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
              <div className="space-y-3 text-xs sm:text-sm">
                <a
                  href={`mailto:${SITE_CONTACT.email}`}
                  className="flex items-center gap-2.5 text-slate-700 hover:text-[#6730e3] font-medium break-all"
                >
                  <Mail className="w-4 h-4 text-[#6730e3] shrink-0" />
                  <span>{SITE_CONTACT.email}</span>
                </a>
                <a
                  href={SITE_CONTACT.phoneHref}
                  className="flex items-center gap-2.5 text-slate-700 hover:text-[#6730e3] font-medium"
                >
                  <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{SITE_CONTACT.phone}</span>
                </a>
                <a
                  href={SITE_CONTACT.website}
                  className="flex items-center gap-2.5 text-slate-700 hover:text-[#6730e3] font-medium"
                >
                  <Globe className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>{SITE_CONTACT.websiteLabel}</span>
                </a>
              </div>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-[#6730e3] to-[#2563eb] p-6 text-white shadow-lg shadow-indigo-500/20">
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-100 mb-1.5">
                Questions or Data Requests?
              </div>
              <p className="text-xs text-indigo-100 leading-relaxed mb-4">
                For privacy inquiries, account deletion, or grievance redressal, email our team directly.
              </p>
              <a
                href={`mailto:${SITE_CONTACT.email}`}
                className="flex items-center justify-center w-full py-2.5 px-4 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold transition-colors"
              >
                Email {SITE_CONTACT.email}
              </a>
            </div>
          </aside>
        </div>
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
