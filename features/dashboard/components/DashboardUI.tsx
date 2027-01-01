"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import React from "react";
import { HAPTIC_DETENT_CLASS, TiltCard } from "@/components/ui/MotionPrimitives";

export function KpiCard({
  label,
  value,
  icon,
  iconBg,
  iconColor,
  borderHover,
  sub,
  labelColor,
  valueColor,
  href,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  borderHover: string;
  sub?: React.ReactNode;
  labelColor?: string;
  valueColor?: string;
  href?: string;
}) {
  const card = (
    <TiltCard className="h-full">
      <div
        className={`group relative overflow-hidden bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow-lg transition-all duration-200 h-full ${HAPTIC_DETENT_CLASS}`}
        onMouseEnter={(e) => (e.currentTarget.style.borderColor = borderHover + "66")}
        onMouseLeave={(e) => (e.currentTarget.style.borderColor = "")}
      >
      {/* Subtle top accent bar */}
      <div
        className="absolute top-0 left-0 right-0 h-[3px] opacity-0 group-hover:opacity-100 transition-opacity"
        style={{ background: iconColor }}
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span
            className="block text-[11px] font-bold uppercase tracking-wider truncate"
            style={{ color: labelColor || "#94a3b8" }}
          >
            {label}
          </span>
          <div
            className="mt-2.5 text-2xl sm:text-[26px] font-extrabold tracking-tight tabular-nums leading-none"
            style={{
              color: valueColor || "#0f172a",
              fontFamily: "var(--font-montserrat), Montserrat, sans-serif",
            }}
          >
            {value}
          </div>
        </div>
        <div
          className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110"
          style={{ background: iconBg, color: iconColor }}
        >
          {icon}
        </div>
      </div>
      {sub && <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">{sub}</div>}
      </div>
    </TiltCard>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full no-underline">
        {card}
      </Link>
    );
  }
  return card;
}

export function DashCard({
  title,
  titleIcon,
  subtitle,
  actionHref,
  actionLabel,
  actionColor,
  rightSlot,
  children,
}: {
  title: string;
  titleIcon?: React.ReactNode;
  subtitle?: string;
  actionHref?: string;
  actionLabel?: string;
  actionColor?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200/80 hover:shadow-md transition-shadow">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2.5 min-w-0">
          {titleIcon && (
            <div className="w-8 h-8 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-center shrink-0">
              {titleIcon}
            </div>
          )}
          <div className="min-w-0">
            <h2
              className="text-[15px] font-bold text-slate-900 leading-tight truncate"
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
            >
              {title}
            </h2>
            {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
        </div>
        {rightSlot}
        {actionHref && !rightSlot && (
          <Link
            href={actionHref}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 text-xs font-bold transition-all"
            style={{ color: actionColor || "#6730e3" }}
          >
            {actionLabel} <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>
      {children}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, { bg: string; color: string; border: string }> = {
    paid: { bg: "#ecfdf5", color: "#047857", border: "#a7f3d0" },
    partially_paid: { bg: "#fffbeb", color: "#b45309", border: "#fde68a" },
    unpaid: { bg: "#fff1f2", color: "#be123c", border: "#fecdd3" },
    pending: { bg: "#fff1f2", color: "#be123c", border: "#fecdd3" },
  };
  const s = styles[status] || styles.unpaid;
  return (
    <span
      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide"
      style={{
        background: s.bg,
        color: s.color,
        border: `1px solid ${s.border}`,
      }}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}
