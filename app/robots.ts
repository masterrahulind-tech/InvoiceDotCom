import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

const PRIVATE_PATHS = [
  "/api/",
  "/dashboard",
  "/admin",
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
];

const PUBLIC_ALLOW = ["/", "/resources", "/resources/", "/login", "/signup", "/llms.txt", "/llms-full.txt"];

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
