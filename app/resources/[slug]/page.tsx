import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  CheckCircle2,
  Lightbulb,
  Receipt,
  ChevronRight,
  List,
} from "lucide-react";
import {
  RESOURCE_ARTICLES,
  getArticleBySlug,
  getRelatedArticles,
} from "@/lib/resources/articles";
import { JsonLd } from "@/components/JsonLd";
import { SITE_FULL_NAME, SITE_NAME, SITE_URL } from "@/lib/seo";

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

const TONE_CHECK = {
  violet: "text-[#6730e3]",
  emerald: "text-emerald-600",
  blue: "text-blue-600",
};

const TONE_AVATAR = {
  violet: "from-[#6730e3] to-indigo-600",
  emerald: "from-emerald-600 to-teal-500",
  blue: "from-blue-600 to-sky-500",
};

export function generateStaticParams() {
  return RESOURCE_ARTICLES.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) {
    return { title: "Article Not Found" };
  }
  const canonicalUrl = `${SITE_URL}/resources/${article.slug}`;
  const publishedTime = Number.isNaN(new Date(article.date).getTime())
    ? undefined
    : new Date(article.date).toISOString();

  return {
    title: article.title,
    description: article.excerpt,
    alternates: {
      canonical: `/resources/${article.slug}`,
    },
    openGraph: {
      type: "article",
      url: canonicalUrl,
      title: `${article.title} | ${SITE_FULL_NAME}`,
      description: article.excerpt,
      publishedTime,
      authors: [article.author],
      section: article.category,
      images: [
        {
          url: article.coverImage,
          alt: article.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: article.excerpt,
      images: [article.coverImage],
    },
  };
}

export default async function ResourceArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  const related = getRelatedArticles(article.slug);
  const articleUrl = `${SITE_URL}/resources/${article.slug}`;
  const publishedIso = Number.isNaN(new Date(article.date).getTime())
    ? undefined
    : new Date(article.date).toISOString();

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: article.title,
        description: article.excerpt,
        url: articleUrl,
        mainEntityOfPage: articleUrl,
        image: article.coverImage.startsWith("http")
          ? article.coverImage
          : `${SITE_URL}${article.coverImage}`,
        ...(publishedIso ? { datePublished: publishedIso, dateModified: publishedIso } : {}),
        author: {
          "@type": "Person",
          name: article.author,
          jobTitle: article.authorRole,
        },
        publisher: {
          "@type": "Organization",
          name: SITE_NAME,
          alternateName: ["IDC", "invoicedotcom", "invoicedot"],
          url: SITE_URL,
          logo: {
            "@type": "ImageObject",
            url: `${SITE_URL}/opengraph-image`,
          },
        },
        articleSection: article.category,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Resources", item: `${SITE_URL}/resources` },
          { "@type": "ListItem", position: 3, name: article.title, item: articleUrl },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-white text-slate-900 flex flex-col font-sans">
      <JsonLd data={articleJsonLd} />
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
              href="/resources"
              className="inline-flex items-center gap-1.5 h-9 px-3 sm:px-3.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">All Articles</span>
              <span className="sm:hidden">Articles</span>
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

      {/* Full-width Editorial Header Band */}
      <section className="w-full bg-gradient-to-b from-slate-50 to-white border-b border-slate-200/80">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-8 sm:pt-12 pb-8 sm:pb-10">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500 mb-6">
            <Link href="/" className="hover:text-[#6730e3] transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <Link href="/resources" className="hover:text-[#6730e3] transition-colors">Resources</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-800">{article.category}</span>
          </nav>

          <div className="max-w-4xl">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border mb-4 ${TONE_BADGE[article.tone]}`}>
              <span className={`w-2 h-2 rounded-full ${TONE_DOT[article.tone]}`} />
              {article.category}
            </span>

            <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.15] text-slate-900">
              {article.title}
            </h1>

            <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-3xl">
              {article.excerpt}
            </p>

            {/* Author & Meta Bar */}
            <div className="mt-7 pt-6 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-4">
              <div className="inline-flex items-center gap-3">
                <span className={`w-10 h-10 rounded-full bg-gradient-to-br ${TONE_AVATAR[article.tone]} text-white text-xs font-extrabold flex items-center justify-center shadow-sm`}>
                  {article.authorInitials}
                </span>
                <div>
                  <div className="text-sm font-bold text-slate-900 leading-tight">{article.author}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{article.authorRole}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm font-semibold text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-slate-400" /> {article.date}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-slate-400" /> {article.readTime}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-width Cover Image Banner */}
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 -mt-1 pt-6 sm:pt-8">
        <div className="w-full aspect-[16/9] sm:aspect-[21/9] rounded-2xl sm:rounded-3xl overflow-hidden bg-slate-900 border border-slate-200 shadow-lg">
          <img
            src={article.coverImage}
            alt={article.title}
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Main Full-Page Two-Column Reading Layout */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14">
        <div className="flex flex-col lg:flex-row gap-10 lg:gap-14 items-start w-full">
          {/* Article Body Column */}
          <article className="w-full lg:flex-1 min-w-0 space-y-10">
            {/* Key Takeaways Highlight */}
            <div className={`rounded-2xl border p-5 sm:p-6 ${TONE_BADGE[article.tone]}`}>
              <div className="text-xs font-extrabold uppercase tracking-widest mb-3">
                Key Takeaways
              </div>
              <ul className="space-y-2.5">
                {article.keyTakeaways.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm sm:text-[15px] leading-relaxed text-slate-800 font-medium">
                    <CheckCircle2 className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 mt-0.5 ${TONE_CHECK[article.tone]}`} />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Mobile-only Quick Table of Contents */}
            <details className="lg:hidden rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4">
              <summary className="list-none flex items-center justify-between cursor-pointer text-xs font-bold uppercase tracking-wider text-slate-700">
                <span className="inline-flex items-center gap-2">
                  <List className="w-4 h-4 text-[#6730e3]" /> On this page
                </span>
                <span className="text-slate-400">{article.sections.length} sections</span>
              </summary>
              <nav className="mt-3 pt-3 border-t border-slate-200 flex flex-col gap-2">
                {article.sections.map((sec, idx) => (
                  <a
                    key={idx}
                    href={`#section-${idx + 1}`}
                    className="text-sm font-medium text-slate-600 hover:text-[#6730e3]"
                  >
                    {idx + 1}. {sec.heading}
                  </a>
                ))}
              </nav>
            </details>

            {/* Body Sections */}
            {article.sections.map((section, idx) => (
              <section key={idx} id={`section-${idx + 1}`} className="scroll-mt-24">
                <h2 className="font-heading text-xl sm:text-2xl lg:text-[26px] font-extrabold tracking-tight text-slate-900 mb-4 leading-snug">
                  {section.heading}
                </h2>

                <div className="space-y-4">
                  {section.paragraphs.map((para, pIdx) => (
                    <p key={pIdx} className="text-[15.5px] sm:text-base lg:text-[17px] leading-[1.85] text-slate-700">
                      {para}
                    </p>
                  ))}
                </div>

                {section.bullets && (
                  <ul className="mt-5 space-y-3 pl-1">
                    {section.bullets.map((b, bIdx) => (
                      <li key={bIdx} className="flex items-start gap-3 text-[15px] sm:text-base leading-relaxed text-slate-700">
                        <span className={`w-2 h-2 rounded-full shrink-0 mt-2.5 ${TONE_DOT[article.tone]}`} />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {section.tip && (
                  <div className="mt-6 flex items-start gap-3.5 p-5 rounded-2xl bg-indigo-50/60 border border-indigo-100 border-l-4 border-l-[#6730e3]">
                    <Lightbulb className="w-5 h-5 text-[#6730e3] shrink-0 mt-0.5" />
                    <p className="text-sm sm:text-[15px] leading-relaxed text-slate-700">
                      <strong className="text-slate-900 font-bold">Pro Tip:</strong> {section.tip}
                    </p>
                  </div>
                )}
              </section>
            ))}

            {/* Inline CTA Banner */}
            <div className="rounded-3xl bg-gradient-to-br from-[#0b0e17] via-[#171b36] to-[#1e1b4b] p-6 sm:p-8 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="max-w-lg">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-[10px] font-bold uppercase tracking-wider text-indigo-200 mb-3">
                  InvoiceDotCom (IDC)
                </span>
                <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                  Ready to simplify your GST billing?
                </h3>
                <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                  Create GST invoices, sync inventory automatically, and collect payments faster with built-in UPI QR codes.
                </p>
              </div>
              <Link
                href="/signup"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-sm font-bold shadow-lg transition-colors shrink-0 w-full sm:w-auto"
              >
                Start Free <ArrowRight className="w-4 h-4 text-[#6730e3]" />
              </Link>
            </div>
          </article>

          {/* Desktop Sticky Sidebar (Table of Contents + CTA) */}
          <aside className="hidden lg:block lg:w-[320px] xl:w-[340px] lg:shrink-0 sticky top-24 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-slate-500 mb-4">
                <List className="w-4 h-4 text-[#6730e3]" /> On this page
              </div>
              <nav className="flex flex-col gap-2.5">
                {article.sections.map((sec, idx) => (
                  <a
                    key={idx}
                    href={`#section-${idx + 1}`}
                    className="group flex items-start gap-2.5 text-sm font-medium text-slate-600 hover:text-[#6730e3] transition-colors leading-snug"
                  >
                    <span className="text-xs font-bold text-slate-400 group-hover:text-[#6730e3] tabular-nums mt-0.5">
                      0{idx + 1}
                    </span>
                    <span>{sec.heading}</span>
                  </a>
                ))}
              </nav>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-[#6730e3] to-[#2563eb] p-6 text-white shadow-lg shadow-indigo-500/20">
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-100 mb-2">
                Free Forever Plan
              </div>
              <h3 className="text-lg font-extrabold leading-snug">
                Try InvoiceDotCom (IDC) for your business
              </h3>
              <p className="mt-2 text-xs text-indigo-100 leading-relaxed">
                Issue GST bills, track party ledgers, and export GSTR-1 JSON in minutes.
              </p>
              <Link
                href="/signup"
                className="mt-5 flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold transition-colors"
              >
                Create Free Account <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </aside>
        </div>

        {/* Related Articles Band */}
        <section className="mt-16 pt-12 border-t border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Continue Reading
            </h2>
            <Link
              href="/resources"
              className="inline-flex items-center gap-1 text-sm font-bold text-[#6730e3] hover:underline"
            >
              All guides <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {related.map((rel) => (
              <Link
                key={rel.slug}
                href={`/resources/${rel.slug}`}
                className="group flex flex-col sm:flex-row gap-4 rounded-2xl border border-slate-200 bg-white p-4 hover:shadow-lg hover:border-indigo-200 transition-all"
              >
                <div className="w-full sm:w-36 h-40 sm:h-28 rounded-xl overflow-hidden bg-slate-900 shrink-0">
                  <img
                    src={rel.coverImage}
                    alt={rel.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="flex flex-col justify-center min-w-0">
                  <span className={`self-start px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border mb-2 ${TONE_BADGE[rel.tone]}`}>
                    {rel.category}
                  </span>
                  <h3 className="text-base font-extrabold text-slate-900 leading-snug group-hover:text-[#6730e3] transition-colors">
                    {rel.title}
                  </h3>
                  <span className="mt-2 text-xs font-semibold text-slate-500">
                    {rel.date} · {rel.readTime}
                  </span>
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
            <Link href="/resources" className="hover:text-slate-900">Resources</Link>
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
