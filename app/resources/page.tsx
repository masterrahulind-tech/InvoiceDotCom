import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Calendar, Clock, Receipt, BookOpen } from "lucide-react";
import { RESOURCE_ARTICLES } from "@/lib/resources/articles";
import { JsonLd } from "@/components/JsonLd";
import { SITE_FULL_NAME, SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Resources & GST Guides",
  description:
    "Practical InvoiceDotCom (IDC) guides on GST e-invoicing, faster invoice collections, party ledgers, and inventory management for Indian businesses.",
  alternates: {
    canonical: "/resources",
  },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/resources`,
    title: `Resources & GST Guides | ${SITE_FULL_NAME}`,
    description:
      "Practical playbooks from IDC (InvoiceDotCom) on GST billing, e-invoicing, inventory sync, and faster payment cycles.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: `${SITE_FULL_NAME} Resources & GST Guides`,
      },
    ],
  },
};

const TONE_BADGE = {
  violet: "bg-violet-50 text-[#6730e3] border-violet-200",
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  blue: "bg-blue-50 text-blue-700 border-blue-200",
};

const TONE_DOT = {
  violet: "bg-[#6730e3]",
  emerald: "bg-emerald-500",
  blue: "bg-blue-600",
};

const TONE_AVATAR = {
  violet: "from-[#6730e3] to-indigo-600",
  emerald: "from-emerald-600 to-teal-500",
  blue: "from-blue-600 to-sky-500",
};

export default function ResourcesIndexPage() {
  const [featured, ...rest] = RESOURCE_ARTICLES;

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-white text-slate-900 flex flex-col font-sans">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: `Resources & GST Guides | ${SITE_FULL_NAME}`,
          url: `${SITE_URL}/resources`,
          description:
            "Guides and playbooks from InvoiceDotCom (IDC) on GST billing, invoicing, inventory management, and business cash flow.",
          hasPart: RESOURCE_ARTICLES.map((a) => ({
            "@type": "Article",
            headline: a.title,
            url: `${SITE_URL}/resources/${a.slug}`,
          })),
        }}
      />
      {/* Full-width Sticky Header */}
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
                IDC Resources
              </span>
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/#blog"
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

      {/* Full-width Hero Band */}
      <section className="w-full bg-gradient-to-br from-[#0b0e17] via-[#151936] to-[#1e1b4b] text-white border-b border-white/10">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-20">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold uppercase tracking-widest text-indigo-200 mb-4">
            <BookOpen className="w-3.5 h-3.5 text-sky-300" />
            IDC Knowledge Hub
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight max-w-3xl">
            Latest Business &amp; GST Articles
          </h1>
          <p className="mt-3 text-sm sm:text-base lg:text-lg text-slate-300 max-w-2xl leading-relaxed">
            In-depth, practical playbooks on GST e-invoicing, faster collections, and modern inventory workflows built for Indian businesses.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-12">
        {/* Featured Full-width Article Banner */}
        {featured && (
          <Link
            href={`/resources/${featured.slug}`}
            className="group flex flex-col lg:flex-row rounded-3xl overflow-hidden border border-slate-200 bg-slate-50/70 hover:bg-white hover:shadow-xl hover:border-indigo-200 transition-all"
          >
            <div className="w-full lg:w-1/2 relative h-60 sm:h-72 lg:h-auto min-h-[260px] bg-slate-900 overflow-hidden shrink-0">
              <img
                src={featured.coverImage}
                alt={featured.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <span className={`absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border bg-white/95 backdrop-blur-sm ${TONE_BADGE[featured.tone]}`}>
                <span className={`w-2 h-2 rounded-full ${TONE_DOT[featured.tone]}`} />
                Featured · {featured.category}
              </span>
            </div>

            <div className="w-full lg:w-1/2 p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-500 mb-3">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" /> {featured.date}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> {featured.readTime}
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug group-hover:text-[#6730e3] transition-colors">
                {featured.title}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                {featured.excerpt}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-slate-200/80">
                <span className="inline-flex items-center gap-2.5 text-sm font-semibold text-slate-700">
                  <span className={`w-8 h-8 rounded-full bg-gradient-to-br ${TONE_AVATAR[featured.tone]} text-white text-[11px] font-extrabold flex items-center justify-center`}>
                    {featured.authorInitials}
                  </span>
                  {featured.author}
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#6730e3] group-hover:gap-2.5 transition-all">
                  Read Full Article <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </div>
          </Link>
        )}

        {/* Rest of Articles */}
        <section>
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-5">
            More Guides
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {rest.map((article) => (
              <Link
                key={article.slug}
                href={`/resources/${article.slug}`}
                className="group flex flex-col rounded-2xl overflow-hidden border border-slate-200 bg-white hover:shadow-lg hover:border-indigo-200 transition-all"
              >
                <div className="relative h-52 sm:h-60 bg-slate-900 overflow-hidden">
                  <img
                    src={article.coverImage}
                    alt={article.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className={`absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border bg-white/95 backdrop-blur-sm ${TONE_BADGE[article.tone]}`}>
                    <span className={`w-2 h-2 rounded-full ${TONE_DOT[article.tone]}`} />
                    {article.category}
                  </span>
                </div>

                <div className="p-6 flex flex-col flex-1">
                  <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-400 mb-2.5">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" /> {article.date}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" /> {article.readTime}
                    </span>
                  </div>
                  <h2 className="text-xl font-extrabold text-slate-900 leading-snug group-hover:text-[#6730e3] transition-colors">
                    {article.title}
                  </h2>
                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed flex-1">
                    {article.excerpt}
                  </p>
                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600">
                      <span className={`w-7 h-7 rounded-full bg-gradient-to-br ${TONE_AVATAR[article.tone]} text-white text-[10px] font-extrabold flex items-center justify-center`}>
                        {article.authorInitials}
                      </span>
                      {article.author}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#6730e3] group-hover:gap-2 transition-all">
                      Read article <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      {/* Clean Full-width Footer */}
      <footer className="w-full bg-slate-50 border-t border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>© 2026 InvoiceDotCom (IDC) · Savera Graphics. All rights reserved.</span>
          <div className="flex flex-wrap items-center justify-center gap-5 font-semibold">
            <Link href="/" className="hover:text-slate-900">Home</Link>
            <Link href="/about" className="hover:text-slate-900">About</Link>
            <Link href="/privacy-policy" className="hover:text-slate-900">Privacy</Link>
            <Link href="/terms" className="hover:text-slate-900">Terms</Link>
            <Link href="/security" className="hover:text-slate-900">Security</Link>
            <Link href="/refund-policy" className="hover:text-slate-900">Refunds</Link>
            <Link href="/login" className="hover:text-slate-900">Login</Link>
            <Link href="/signup" className="text-[#6730e3] hover:underline">Get Started Free</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
