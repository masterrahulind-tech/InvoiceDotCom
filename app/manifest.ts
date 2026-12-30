import type { MetadataRoute } from "next";
import {
  SITE_BRAND_COLORS,
  SITE_DESCRIPTION,
  SITE_FULL_NAME,
  SITE_SHORT_NAME,
} from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_FULL_NAME} — GST Billing & Accounting Suite`,
    short_name: SITE_SHORT_NAME,
    description: SITE_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: SITE_BRAND_COLORS.primary,
    categories: ["business", "finance", "productivity"],
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
