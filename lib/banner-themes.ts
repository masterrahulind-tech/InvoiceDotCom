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
  emoji: string;
  containerClass: string;
  accentBadgeClass: string;
  orb1Class: string;
  orb2Class: string;
  sparkleColor: string;
  topStripClass: string;
  headerTintClass: string;
  pageBgClass: string;
}

export const BANNER_THEMES: Record<BannerThemeId, BannerThemeConfig> = {
  clean: {
    id: "clean",
    label: "IDC Royal Gradient (Default)",
    emoji: "✨",
    containerClass:
      "bg-gradient-to-br from-[#1e0b4b] via-[#311b92] to-[#1d4ed8] border-white/10 text-white shadow-xl",
    accentBadgeClass: "bg-white/15 text-indigo-100 border-white/20",
    orb1Class: "bg-fuchsia-500/30",
    orb2Class: "bg-cyan-400/20",
    sparkleColor: "bg-cyan-300/60",
    topStripClass: "bg-gradient-to-r from-[#1e0b4b] via-[#4f28c9] to-[#1d4ed8] text-white",
    headerTintClass: "bg-white/95 border-slate-200/80",
    pageBgClass: "bg-[#f8fafc]",
  },
  diwali: {
    id: "diwali",
    label: "Diwali & Festive Gold",
    emoji: "🪔",
    containerClass:
      "bg-gradient-to-br from-[#2a1205] via-[#7c2d12] to-[#b45309] border-amber-300/25 text-white shadow-xl",
    accentBadgeClass: "bg-amber-400/20 text-amber-200 border-amber-300/35",
    orb1Class: "bg-amber-400/35",
    orb2Class: "bg-orange-500/30",
    sparkleColor: "bg-amber-300/80",
    topStripClass: "bg-gradient-to-r from-[#451a03] via-[#b45309] to-[#d97706] text-amber-50",
    headerTintClass: "bg-gradient-to-r from-amber-50/90 via-white/95 to-orange-50/90 border-amber-200/80",
    pageBgClass: "bg-gradient-to-b from-amber-50/45 via-[#f8fafc] to-[#f8fafc]",
  },
  holi: {
    id: "holi",
    label: "Holi Color Splash",
    emoji: "🎨",
    containerClass:
      "bg-gradient-to-br from-[#4a044e] via-[#6d28d9] to-[#0284c7] border-pink-300/25 text-white shadow-xl",
    accentBadgeClass: "bg-pink-400/20 text-pink-100 border-pink-300/35",
    orb1Class: "bg-pink-500/35",
    orb2Class: "bg-cyan-400/30",
    sparkleColor: "bg-pink-300/80",
    topStripClass: "bg-gradient-to-r from-[#701a75] via-[#db2777] to-[#0284c7] text-white",
    headerTintClass: "bg-gradient-to-r from-pink-50/85 via-white/95 to-sky-50/85 border-pink-200/70",
    pageBgClass: "bg-gradient-to-b from-pink-50/35 via-[#f8fafc] to-[#f8fafc]",
  },
  new_year: {
    id: "new_year",
    label: "New Year Celebration",
    emoji: "🎉",
    containerClass:
      "bg-gradient-to-br from-[#0f172a] via-[#312e81] to-[#0f766e] border-amber-300/30 text-white shadow-xl",
    accentBadgeClass: "bg-amber-400/20 text-amber-200 border-amber-300/35",
    orb1Class: "bg-amber-400/30",
    orb2Class: "bg-emerald-400/25",
    sparkleColor: "bg-amber-300/85",
    topStripClass: "bg-gradient-to-r from-[#0f172a] via-[#4338ca] to-[#0f766e] text-amber-100",
    headerTintClass: "bg-gradient-to-r from-indigo-50/90 via-white/95 to-emerald-50/85 border-indigo-200/80",
    pageBgClass: "bg-gradient-to-b from-indigo-50/45 via-[#f8fafc] to-[#f8fafc]",
  },
  monsoon_sale: {
    id: "monsoon_sale",
    label: "Mega Sale & Offers",
    emoji: "⚡",
    containerClass:
      "bg-gradient-to-br from-[#0c4a6e] via-[#1d4ed8] to-[#4f46e5] border-sky-300/25 text-white shadow-xl",
    accentBadgeClass: "bg-sky-400/20 text-sky-100 border-sky-300/35",
    orb1Class: "bg-sky-400/30",
    orb2Class: "bg-indigo-400/30",
    sparkleColor: "bg-sky-200/80",
    topStripClass: "bg-gradient-to-r from-[#0c4a6e] via-[#2563eb] to-[#4f46e5] text-sky-50",
    headerTintClass: "bg-gradient-to-r from-sky-50/90 via-white/95 to-indigo-50/90 border-sky-200/80",
    pageBgClass: "bg-gradient-to-b from-sky-50/40 via-[#f8fafc] to-[#f8fafc]",
  },
  sponsored_ad: {
    id: "sponsored_ad",
    label: "Sponsored Ad / Partner",
    emoji: "📣",
    containerClass:
      "bg-gradient-to-br from-[#1e0b4b] via-[#4c1d95] to-[#2563eb] border-violet-300/25 text-white shadow-xl",
    accentBadgeClass: "bg-violet-400/20 text-violet-100 border-violet-300/35",
    orb1Class: "bg-fuchsia-500/30",
    orb2Class: "bg-blue-400/25",
    sparkleColor: "bg-violet-200/75",
    topStripClass: "bg-gradient-to-r from-[#2e1065] via-[#6d28d9] to-[#2563eb] text-violet-50",
    headerTintClass: "bg-gradient-to-r from-violet-50/90 via-white/95 to-blue-50/90 border-violet-200/80",
    pageBgClass: "bg-gradient-to-b from-violet-50/35 via-[#f8fafc] to-[#f8fafc]",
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
  const lower = title.toLowerCase();
  if (type === "FESTIVAL") {
    if (lower.includes("new year") || lower.includes("2026") || lower.includes("2027")) {
      return { theme: "new_year", cleanTitle: title };
    }
    if (lower.includes("holi") || lower.includes("rang")) {
      return { theme: "holi", cleanTitle: title };
    }
    if (lower.includes("sale") || lower.includes("offer") || lower.includes("monsoon")) {
      return { theme: "monsoon_sale", cleanTitle: title };
    }
    return { theme: "diwali", cleanTitle: title };
  }
  if (type === "AD") return { theme: "sponsored_ad", cleanTitle: title };
  return { theme: "clean", cleanTitle: title };
}

export function extractImageFromMessage(message: string): {
  imageUrl: string | null;
  cleanMessage: string;
} {
  const match = message.match(/^\[img:((?:https?:\/\/|\/)[^\]]+)\]\s*([\s\S]*)$/i);
  if (match) {
    return {
      imageUrl: match[1],
      cleanMessage: match[2],
    };
  }
  return { imageUrl: null, cleanMessage: message };
}
