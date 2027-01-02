import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

const PRIVATE_PATHS = [
  "/api/",
  "/dashboard",
  "/admin",
  "/super-admin",
  "/settings",
  "/invoices",
  "/inventory",
  "/parties",
  "/clients",
  "/expenses",
  "/reports",
  "/commissions",
  "/properties",
  "/transactions",
  "/onboarding",
  "/print",
  "/forgot-password",
  "/inv/",
  "/tap/",
];

const PUBLIC_ALLOW = [
  "/",
  "/about",
  "/resources",
  "/resources/",
  "/restro-pos/register",
  "/register/",
  "/privacy-policy",
  "/terms",
  "/security",
  "/refund-policy",
  "/login",
  "/signup",
  "/llms.txt",
  "/llms-full.txt",
  "/923ed9bf2e4b4892a8f92d1fe1ac1044.txt",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: PUBLIC_ALLOW,
        disallow: PRIVATE_PATHS,
      },
      // Explicitly allow major search & AI answer engines to index public pages
      {
        userAgent: [
          "Googlebot",
          "Google-Extended",
          "Bingbot",
          "OAI-SearchBot",
          "GPTBot",
          "ChatGPT-User",
          "PerplexityBot",
          "ClaudeBot",
          "Claude-Web",
          "Applebot-Extended",
        ],
        allow: PUBLIC_ALLOW,
        disallow: PRIVATE_PATHS,
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
