"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import {
  BANNER_THEMES,
  DEFAULT_CODE_BANNER,
  extractImageFromMessage,
  extractThemeFromTitle,
  type BannerThemeId,
} from "@/lib/banner-themes";

interface ActiveCampaign {
  theme: BannerThemeId;
  badge: string;
  title: string;
  message: string;
  imageUrl?: string | null;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
}

export function PageHeroBanner({
  badge,
  badgeIcon,
  extraBadges,
  title,
  titleIcon,
  subtitle,
  actions,
}: {
  badge?: string;
  badgeIcon?: React.ReactNode;
  extraBadges?: React.ReactNode;
  title: string;
  titleIcon?: React.ReactNode;
  subtitle: string;
  actions?: React.ReactNode;
}) {
  const [campaign, setCampaign] = useState<ActiveCampaign | null>(DEFAULT_CODE_BANNER);

  useEffect(() => {
    let active = true;
    fetch("/api/notifications", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.notifications) return;
        const bannerNotif = (
          data.notifications as Array<{
            type: string;
            title: string;
            message: string;
            ctaLabel: string | null;
            ctaUrl: string | null;
          }>
        ).find((n) => n.type === "FESTIVAL" || n.type === "AD");

        if (bannerNotif) {
          const { theme, cleanTitle } = extractThemeFromTitle(
            bannerNotif.title,
            bannerNotif.type
          );
          const { imageUrl, cleanMessage } = extractImageFromMessage(bannerNotif.message);
          setCampaign({
            theme,
            badge: bannerNotif.type === "FESTIVAL" ? "Festive Special" : "Featured Ad",
            title: cleanTitle,
            message: cleanMessage,
            imageUrl,
            ctaLabel: bannerNotif.ctaLabel,
            ctaUrl: bannerNotif.ctaUrl,
          });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const theme = BANNER_THEMES[campaign?.theme || "clean"] || BANNER_THEMES.clean;
  const hasFestivalMotion = Boolean(campaign && campaign.theme !== "clean");

  return (
    <section
      className={`relative overflow-hidden rounded-3xl border p-6 sm:p-7 transition-all duration-300 ${theme.containerClass}`}
    >
      {/* Optional Realistic Background Image (Festival / Ad Campaign) */}
      {campaign?.imageUrl && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={campaign.imageUrl}
            alt={campaign.title}
            className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#1e0b4b]/90 via-[#311b92]/75 to-[#1d4ed8]/65" />
        </>
      )}

      {/* Ambient Royal / Festival Orbs */}
      <div
        className={`pointer-events-none absolute -top-24 -right-20 w-72 h-72 rounded-full blur-3xl ${theme.orb1Class} ${
          hasFestivalMotion ? "animate-pulse" : ""
        }`}
      />
      <div
        className={`pointer-events-none absolute -bottom-24 left-1/3 w-64 h-64 rounded-full blur-3xl ${theme.orb2Class} ${
          hasFestivalMotion ? "animate-pulse" : ""
        }`}
        style={{ animationDelay: "1.2s" }}
      />

      {hasFestivalMotion && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <span className={`absolute top-4 right-1/4 w-2 h-2 rounded-full ${theme.sparkleColor} animate-ping`} />
          <span
            className={`absolute bottom-5 right-1/3 w-1.5 h-1.5 rounded-full ${theme.sparkleColor} animate-bounce`}
            style={{ animationDuration: "2.8s" }}
          />
          <span
            className={`absolute top-8 left-1/2 w-1.5 h-1.5 rounded-full ${theme.sparkleColor} animate-pulse`}
          />
        </div>
      )}

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="min-w-0">
          {(badge || extraBadges) && (
            <div className="flex flex-wrap items-center gap-2 mb-2.5">
              {badge && (
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wider ${theme.accentBadgeClass}`}
                >
                  {badgeIcon}
                  {badge}
                </span>
              )}
              {extraBadges}
            </div>
          )}

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-2.5">
            {titleIcon && (
              <span className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 text-white flex items-center justify-center shrink-0">
                {titleIcon}
              </span>
            )}
            <span className="truncate">{title}</span>
          </h1>
          <p className="text-sm text-indigo-100/85 mt-1">{subtitle}</p>
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start lg:self-auto">
            {actions}
          </div>
        )}
      </div>

      {/* Optional Super Admin / Code Festival & Ad Strip */}
      {campaign && (
        <div className="relative z-10 mt-4 pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-extrabold uppercase tracking-wider shrink-0 ${theme.accentBadgeClass}`}
            >
              <Sparkles className="w-3 h-3" /> {campaign.badge}
            </span>
            <span className="font-bold text-white truncate">{campaign.title}</span>
            <span className="text-indigo-100/85 hidden sm:inline truncate">— {campaign.message}</span>
          </div>
          {campaign.ctaUrl && campaign.ctaLabel && (
            <Link
              href={campaign.ctaUrl}
              className="inline-flex items-center gap-1 font-bold text-amber-200 hover:text-white hover:underline shrink-0"
            >
              {campaign.ctaLabel} <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
