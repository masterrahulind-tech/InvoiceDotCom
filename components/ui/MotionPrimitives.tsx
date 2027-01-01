"use client";

import React, { useEffect, useRef, useState } from "react";
import { Heart, Loader2 } from "lucide-react";

/** 6. Haptic detents — subtle tactile vibration + crisp press detent */
export function triggerHaptic(style: "light" | "medium" = "light") {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    navigator.vibrate(style === "medium" ? [12, 20, 12] : 8);
  }
}

export const HAPTIC_DETENT_CLASS =
  "active:scale-[0.96] transition-transform duration-150 ease-out";

/** 1. Skeleton handoff — shimmering skeleton -> smooth content crossfade */
export function SkeletonHandoff({
  loading,
  skeleton,
  children,
  className = "",
}: {
  loading: boolean;
  skeleton: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  if (loading) {
    return <div className={`animate-pulse ${className}`}>{skeleton}</div>;
  }
  return (
    <div
      className={`animate-in fade-in slide-in-from-bottom-1 duration-300 ${className}`}
    >
      {children}
    </div>
  );
}

/** 2. Tab pill glide — smooth sliding pill indicator across tabs */
export function GlideTabs<T extends string>({
  tabs,
  activeId,
  onChange,
  className = "",
  dark = false,
}: {
  tabs: Array<{ id: T; label: string; badge?: number | string }>;
  activeId: T;
  onChange: (id: T) => void;
  className?: string;
  dark?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number }>({ left: 4, width: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const activeBtn = el.querySelector<HTMLElement>(`[data-tab-id="${activeId}"]`);
    if (activeBtn) {
      setPill({ left: activeBtn.offsetLeft, width: activeBtn.offsetWidth });
    }
  }, [activeId, tabs]);

  return (
    <div
      ref={containerRef}
      className={`relative inline-flex items-center gap-1 p-1 rounded-2xl border ${
        dark
          ? "bg-[#100f23] border-white/10"
          : "bg-[#f3f0e9] border-[#e6e0d4]"
      } ${className}`}
    >
      {pill.width > 0 && (
        <span
          aria-hidden="true"
          className={`absolute top-1 bottom-1 rounded-xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            dark
              ? "bg-gradient-to-r from-[#4f28c9] to-[#6e45e2] shadow-md"
              : "bg-white shadow-sm border border-[#e6e0d4]/80"
          }`}
          style={{ left: pill.left, width: pill.width }}
        />
      )}
      {tabs.map((t) => {
        const active = t.id === activeId;
        return (
          <button
            key={t.id}
            type="button"
            data-tab-id={t.id}
            onClick={() => {
              triggerHaptic("light");
              onChange(t.id);
            }}
            className={`relative z-10 px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${HAPTIC_DETENT_CLASS} ${
              active
                ? dark
                  ? "text-white"
                  : "text-[#100f23]"
                : dark
                ? "text-slate-400 hover:text-white"
                : "text-[#6b655a] hover:text-[#100f23]"
            }`}
          >
            <span>{t.label}</span>
            {t.badge !== undefined && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  active
                    ? "bg-[#4f28c9]/15 text-[#4f28c9]"
                    : "bg-black/5 text-slate-500"
                }`}
              >
                {t.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** 3. Liquid heart — springy interactive favorite/pin heart with burst ring */
export function LiquidHeart({
  active,
  onToggle,
  label,
}: {
  active: boolean;
  onToggle: () => void;
  label?: string;
}) {
  const [burst, setBurst] = useState(false);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        triggerHaptic("medium");
        setBurst(true);
        window.setTimeout(() => setBurst(false), 450);
        onToggle();
      }}
      aria-label={label || "Favorite"}
      className={`relative inline-flex items-center justify-center w-8 h-8 rounded-full border transition-all cursor-pointer ${HAPTIC_DETENT_CLASS} ${
        active
          ? "bg-rose-50 border-rose-200 text-rose-500 shadow-sm"
          : "bg-white/80 border-slate-200 text-slate-400 hover:text-rose-500"
      }`}
    >
      {burst && (
        <span className="absolute inset-0 rounded-full border-2 border-rose-400 animate-ping opacity-60 pointer-events-none" />
      )}
      <Heart
        className={`w-4 h-4 transition-transform duration-300 ${
          active ? "fill-rose-500 scale-110" : "scale-100"
        }`}
      />
    </button>
  );
}

/** 4. Shared element — smooth morphing drawer/modal container */
export function SharedDrawer({
  open,
  onClose,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#100f23]/45 backdrop-blur-xs animate-in fade-in duration-200"
        onClick={onClose}
      />
      <div
        className={`relative z-10 h-full bg-white shadow-2xl border-l border-[#e6e0d4] flex flex-col animate-in slide-in-from-right duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          wide ? "w-full max-w-2xl" : "w-full max-w-md"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

/** 5. Velocity tilt — subtle 3D perspective tilt on pointer movement */
export function TiltCard({
  children,
  className = "",
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState("perspective(900px) rotateX(0deg) rotateY(0deg)");

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    const rx = (-py * 5).toFixed(2);
    const ry = (px * 5).toFixed(2);
    setTransform(`perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(2px)`);
  };

  return (
    <div
      ref={ref}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={() => setTransform("perspective(900px) rotateX(0deg) rotateY(0deg)")}
      style={{ transform, transition: "transform 180ms cubic-bezier(0.22,1,0.36,1)" }}
      className={className}
    >
      {children}
    </div>
  );
}

/** 7. Number roll — smooth cubic-ease-out counting animation */
export function RollingNumber({
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
  className = "",
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
}) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(0);

  useEffect(() => {
    const start = prevRef.current;
    const end = Number.isFinite(value) ? value : 0;
    if (start === end) {
      setDisplay(end);
      return;
    }
    const duration = 520;
    const startTime = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(start + (end - start) * eased);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        prevRef.current = end;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  const formatted =
    decimals > 0
      ? display.toLocaleString("en-IN", {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      : Math.round(display).toLocaleString("en-IN");

  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

/** 8. Stack recede — subtly recedes workspace stack when modal/drawer is open */
export function StackRecede({
  active,
  children,
  className = "",
}: {
  active: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] origin-top ${
        active ? "scale-[0.985] opacity-85" : "scale-100 opacity-100"
      } ${className}`}
    >
      {children}
    </div>
  );
}

/** 9. Hold to confirm — press-and-hold progress button for critical actions */
export function HoldToConfirmButton({
  label,
  holdingLabel = "Keep holding...",
  onConfirm,
  durationMs = 800,
  className = "",
  disabled = false,
}: {
  label: string;
  holdingLabel?: string;
  onConfirm: () => void;
  durationMs?: number;
  className?: string;
  disabled?: boolean;
}) {
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  const stop = () => {
    if (timerRef.current) {
      cancelAnimationFrame(timerRef.current);
      timerRef.current = null;
    }
    setProgress(0);
  };

  const start = () => {
    if (disabled) return;
    triggerHaptic("light");
    startRef.current = performance.now();
    const step = (now: number) => {
      const pct = Math.min(100, ((now - startRef.current) / durationMs) * 100);
      setProgress(pct);
      if (pct >= 100) {
        triggerHaptic("medium");
        stop();
        onConfirm();
      } else {
        timerRef.current = requestAnimationFrame(step);
      }
    };
    timerRef.current = requestAnimationFrame(step);
  };

  useEffect(() => () => stop(), []);

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      className={`relative overflow-hidden select-none cursor-pointer ${HAPTIC_DETENT_CLASS} ${className}`}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 bg-white/25 transition-none pointer-events-none"
        style={{ width: `${progress}%` }}
      />
      <span className="relative z-10 flex items-center justify-center gap-1.5">
        {progress > 0 ? holdingLabel : label}
      </span>
    </button>
  );
}

/** 10. Button to progress — morphs cleanly into inline progress state during async action */
export function ProgressButton({
  loading,
  idleLabel,
  loadingLabel = "Saving...",
  onClick,
  type = "button",
  disabled = false,
  className = "",
  icon,
}: {
  loading: boolean;
  idleLabel: string;
  loadingLabel?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  className?: string;
  icon?: React.ReactNode;
}) {
  return (
    <button
      type={type}
      disabled={loading || disabled}
      onClick={() => {
        triggerHaptic("light");
        onClick?.();
      }}
      className={`relative overflow-hidden inline-flex items-center justify-center gap-2 transition-all duration-300 cursor-pointer disabled:opacity-60 ${HAPTIC_DETENT_CLASS} ${className}`}
    >
      {loading && (
        <span className="absolute inset-x-0 bottom-0 h-0.5 bg-white/40 overflow-hidden">
          <span className="block h-full w-1/2 bg-white animate-[progressSlide_1s_ease-in-out_infinite]" />
        </span>
      )}
      {loading ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{loadingLabel}</span>
        </>
      ) : (
        <>
          {icon}
          <span>{idleLabel}</span>
        </>
      )}
    </button>
  );
}
