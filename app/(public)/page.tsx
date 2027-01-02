import fs from "fs";
import path from "path";
import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import {
  SITE_ALTERNATE_NAMES,
  SITE_CONTACT,
  SITE_DESCRIPTION,
  SITE_FULL_NAME,
  SITE_NAME,
  SITE_URL,
} from "@/lib/seo";

export const metadata: Metadata = {
  title: `${SITE_FULL_NAME} — GST Billing, Invoice, Inventory & Accounting Suite`,
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    title: `${SITE_FULL_NAME} — GST Billing, Invoice, Inventory & Accounting Suite`,
    description: SITE_DESCRIPTION,
    siteName: SITE_FULL_NAME,
    images: [
      {
        url: "/og-image.jpg?v=20270102",
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: `${SITE_FULL_NAME} — GST Billing, Invoice, Inventory & Accounting Suite`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_FULL_NAME} — GST Billing, Invoice & Accounting Suite`,
    description: SITE_DESCRIPTION,
    images: ["/og-image.jpg?v=20270102"],
  },
};

const LANDING_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      alternateName: SITE_ALTERNATE_NAMES,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/og-image.jpg?v=20270102`,
      },
      description: SITE_DESCRIPTION,
      email: SITE_CONTACT.email,
      telephone: SITE_CONTACT.phone,
      address: {
        "@type": "PostalAddress",
        streetAddress: "Connaught Place",
        addressLocality: "New Delhi",
        postalCode: "110001",
        addressCountry: "IN",
      },
      contactPoint: {
        "@type": "ContactPoint",
        telephone: SITE_CONTACT.phone,
        email: SITE_CONTACT.email,
        contactType: "customer support",
        areaServed: "IN",
        availableLanguage: ["English", "Hindi"],
      },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_FULL_NAME,
      alternateName: SITE_ALTERNATE_NAMES,
      description: SITE_DESCRIPTION,
      inLanguage: "en-IN",
      publisher: {
        "@id": `${SITE_URL}/#organization`,
      },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#software`,
      name: SITE_FULL_NAME,
      alternateName: SITE_ALTERNATE_NAMES,
      url: SITE_URL,
      applicationCategory: "BusinessApplication",
      applicationSubCategory: "GST Billing & Accounting Software",
      operatingSystem: "Web, Android, iOS, Windows, macOS",
      inLanguage: "en-IN",
      description: SITE_DESCRIPTION,
      provider: {
        "@id": `${SITE_URL}/#organization`,
      },
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "INR",
        description:
          "1-Month Free starter plan, plus Monthly, 6-Month, and Yearly plans for businesses of all sizes",
      },
      featureList: [
        "GST-compliant invoice generation (CGST, SGST, IGST, cess, HSN/SAC)",
        "Restaurant Split-Screen POS, Multi-Round KOT, Kitchen Display (KDS) & Loyalty",
        "Real Estate Property OS, unit listings & broker commission tracking",
        "E-invoice and E-way bill creation",
        "Real-time inventory tracking with barcode generator and scanner",
        "IDC digital party ledger (GAVE/GOT udhaar passbook) and CRM",
        "Embedded UPI payment QR codes on invoices",
        "WhatsApp invoice sharing and automated payment reminders",
        "GSTR-1 JSON report export for CA and tax filing",
        "A4, A5, and 2-inch / 3-inch thermal POS printing",
        "Bill-wise profit tracking, expenses, and multi-branch support",
      ],
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: [
        {
          "@type": "Question",
          name: "Is InvoiceDotCom fully GST compliant?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes! Fully compliant with Indian GST regulations. We support automatic CGST, SGST, IGST, and cess calculations with HSN/SAC codes and GSTR-1 JSON exports ready for your CA.",
          },
        },
        {
          "@type": "Question",
          name: "How does the IDC Party Ledger work?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Record GAVE (credit) and GOT (payment received) entries for every customer or supplier. View running passbook balances and send one-click WhatsApp reminders for overdue dues.",
          },
        },
        {
          "@type": "Question",
          name: "Can I print invoices on thermal printers?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Absolutely! InvoiceDotCom supports classic A4 and A5 PDF formats as well as standard 2-inch and 3-inch POS thermal printers for fast retail checkout counters.",
          },
        },
        {
          "@type": "Question",
          name: "Does InvoiceDotCom include a Restaurant POS and Kitchen Display (KDS)?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes! IDC Restaurant OS includes split-screen table POS, parallel takeaway/delivery billing, multi-round KOT, live Kitchen Display System (KDS), loyalty points, and an NFC/QR Google Review funnel.",
          },
        },
        {
          "@type": "Question",
          name: "Which business categories does InvoiceDotCom (IDC) support?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "IDC supports businesses of all sizes across 10+ verticals: Restaurants & Cloud Kitchens, Real Estate & Property OS, Retail & Supermarkets, Pharmacy & Medical Stores, Wholesale & Distribution, Services & Agencies, Healthcare Clinics, Logistics, and Education.",
          },
        },
      ],
    },
  ],
};

export default function LandingPage() {
  const filePath = path.join(process.cwd(), "public", "landing.html");
  const htmlContent = fs.readFileSync(filePath, "utf8");

  // Extract all <style> tags AND <body> content so no CSS rules are stripped
  const styles = htmlContent.match(/<style[^>]*>[\s\S]*?<\/style>/gi) || [];
  const bodyMatch = htmlContent.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  const body = bodyMatch ? bodyMatch[1] : htmlContent;

  const fullRenderHtml = styles.join("\n") + "\n" + body.replace(/\r\n/g, "\n");

  return (
    <>
      <JsonLd data={LANDING_JSON_LD} />
      <div
        suppressHydrationWarning={true}
        dangerouslySetInnerHTML={{ __html: fullRenderHtml }}
      />
    </>
  );
}
