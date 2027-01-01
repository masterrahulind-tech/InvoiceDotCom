export type BannerThemeId =
  | "clean"
  | "diwali"
  | "holi"
  | "new_year"
  | "monsoon_sale"
  | "sponsored_ad";

export interface BannerThemeConfig {
  id: BannerThemeId;
  label: string;
  containerClass: string;
  accentBadgeClass: string;
  orb1Class: string;
  orb2Class: string;
  sparkleColor: string;
}

export const BANNER_THEMES: Record<BannerThemeId, BannerThemeConfig> = {
  clean: {
    id: "clean",
    label: "IDC Royal Gradient (Default)",
    containerClass:
      "bg-gradient-to-br from-[#1e0b4b] via-[#311b92] to-[#1d4ed8] border-white/10 text-white shadow-xl",
    accentBadgeClass: "bg-white/15 text-indigo-100 border-white/20",
    orb1Class: "bg-fuchsia-500/30",
    orb2Class: "bg-cyan-400/20",
    sparkleColor: "bg-cyan-300/60",
  },
  diwali: {
    id: "diwali",
    label: "Diwali & Festive Gold",
    containerClass:
      "bg-gradient-to-br from-[#2a1205] via-[#7c2d12] to-[#b45309] border-amber-300/25 text-white shadow-xl",
    accentBadgeClass: "bg-amber-400/20 text-amber-200 border-amber-300/35",
    orb1Class: "bg-amber-400/35",
    orb2Class: "bg-orange-500/30",
    sparkleColor: "bg-amber-300/80",
  },
  holi: {
    id: "holi",
    label: "Holi Color Splash",
    containerClass:
      "bg-gradient-to-br from-[#4a044e] via-[#6d28d9] to-[#0284c7] border-pink-300/25 text-white shadow-xl",
    accentBadgeClass: "bg-pink-400/20 text-pink-100 border-pink-300/35",
    orb1Class: "bg-pink-500/35",
    orb2Class: "bg-cyan-400/30",
    sparkleColor: "bg-pink-300/80",
  },
  new_year: {
    id: "new_year",
    label: "New Year Celebration",
    containerClass:
      "bg-gradient-to-br from-[#0f172a] via-[#312e81] to-[#0f766e] border-cyan-300/25 text-white shadow-xl",
    accentBadgeClass: "bg-cyan-400/20 text-cyan-100 border-cyan-300/35",
    orb1Class: "bg-indigo-400/30",
    orb2Class: "bg-emerald-400/25",
    sparkleColor: "bg-emerald-300/80",
  },
  monsoon_sale: {
    id: "monsoon_sale",
    label: "Mega Sale & Offers",
    containerClass:
      "bg-gradient-to-br from-[#0c4a6e] via-[#1d4ed8] to-[#4f46e5] border-sky-300/25 text-white shadow-xl",
    accentBadgeClass: "bg-sky-400/20 text-sky-100 border-sky-300/35",
    orb1Class: "bg-sky-400/30",
    orb2Class: "bg-indigo-400/30",
    sparkleColor: "bg-sky-200/80",
  },
  sponsored_ad: {
    id: "sponsored_ad",
    label: "Sponsored Ad / Partner",
    containerClass:
      "bg-gradient-to-br from-[#1e0b4b] via-[#4c1d95] to-[#2563eb] border-violet-300/25 text-white shadow-xl",
    accentBadgeClass: "bg-violet-400/20 text-violet-100 border-violet-300/35",
    orb1Class: "bg-fuchsia-500/30",
    orb2Class: "bg-blue-400/25",
    sparkleColor: "bg-violet-200/75",
  },
};

// Optional code-level default festival/ad override (null = use Super Admin live campaigns or Royal Gradient)
export const DEFAULT_CODE_BANNER: null | {
  theme: BannerThemeId;
  badge: string;
  title: string;
  message: string;
  imageUrl?: string;
  ctaLabel?: string;
  ctaUrl?: string;
} = null;

export function extractThemeFromTitle(title: string, type: string): {
  theme: BannerThemeId;
  cleanTitle: string;
} {
  const match = title.match(/^\[(diwali|holi|new_year|monsoon_sale|sponsored_ad|clean)\]\s*(.*)$/i);
  if (match) {
    return {
      theme: match[1].toLowerCase() as BannerThemeId,
      cleanTitle: match[2],
    };
  }
  if (type === "FESTIVAL") return { theme: "diwali", cleanTitle: title };
  if (type === "AD") return { theme: "sponsored_ad", cleanTitle: title };
  return { theme: "clean", cleanTitle: title };
}

export function extractImageFromMessage(message: string): {
  imageUrl: string | null;
  cleanMessage: string;
} {
  const match = message.match(/^\[img:(https?:\/\/[^\]]+)\]\s*([\s\S]*)$/i);
  if (match) {
    return {
      imageUrl: match[1],
      cleanMessage: match[2],
    };
  }
  return { imageUrl: null, cleanMessage: message };
}
