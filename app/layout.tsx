import type { Metadata, Viewport } from "next";
import "./globals.css";
import { VisitorTracker } from "@/components/VisitorTracker";
import {
  SITE_BRAND_COLORS,
  SITE_DESCRIPTION,
  SITE_FULL_NAME,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_URL,
} from "@/lib/seo";

const googleVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim();

export const viewport: Viewport = {
  themeColor: SITE_BRAND_COLORS.primary,
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_FULL_NAME} — GST Billing, Invoice, Inventory & Accounting Suite`,
    template: `%s | ${SITE_FULL_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_FULL_NAME,
  keywords: SITE_KEYWORDS,
  authors: [{ name: SITE_FULL_NAME, url: SITE_URL }],
  creator: SITE_FULL_NAME,
  publisher: SITE_NAME,
  category: "Business Software",
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: "/favicon.png",
    shortcut: "/favicon.png",
    apple: "/apple-icon.png",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: SITE_FULL_NAME,
    title: `${SITE_FULL_NAME} — GST Billing, Invoice, Inventory & Accounting Suite`,
    description: SITE_DESCRIPTION,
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
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  ...(googleVerification
    ? {
        verification: {
          google: googleVerification,
        },
      }
    : {}),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className="h-full antialiased light">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Montserrat:wght@400;500;600;700;800&family=Open+Sans:wght@400;600;700&family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col font-sans bg-surface text-on-surface">
        <VisitorTracker />
        {children}
      </body>
    </html>
  );
}
