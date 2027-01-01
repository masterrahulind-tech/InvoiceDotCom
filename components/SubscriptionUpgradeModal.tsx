"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, CheckCircle2, Users, FileText, X } from "lucide-react";
import { BUSINESS_CATEGORIES, PLATFORM_SERVICES } from "@/lib/entitlements";
import {
  GlideTabs,
  HAPTIC_DETENT_CLASS,
  LiquidHeart,
  ProgressButton,
  RollingNumber,
  SkeletonHandoff,
  TiltCard,
} from "@/components/ui/MotionPrimitives";

interface PublicPlan {
  id: string;
  name: string;
  priceMonthly: number;
  priceYearly: number;
  features: string[];
  serviceKeys: string[];
  businessCategory: string;
  invoiceLimitMonthly: number;
  invoiceLimitYearly: number;
  maxUsers: number;
}

export function SubscriptionUpgradeModal({
  open,
  onClose,
  currentPlanName,
  lockedFeatureLabel,
  invoicesUsedMonth = 0,
  invoiceLimitMonthly = 0,
}: {
  open: boolean;
  onClose: () => void;
  currentPlanName: string;
  lockedFeatureLabel?: string;
  invoicesUsedMonth?: number;
  invoiceLimitMonthly?: number;
}) {
  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState<PublicPlan[]>([]);
  const [vertical, setVertical] = useState("other");
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("yearly");
  const [catFilter, setCatFilter] = useState<"recommended" | "all">("recommended");
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [requestingId, setRequestingId] = useState<string | null>(null);
  const [requestedMsg, setRequestedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch("/api/plans", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d) {
          setPlans(d.plans || []);
          setVertical(d.businessVertical || "other");
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const visiblePlans = useMemo(() => {
    if (catFilter === "all") return plans;
    const matched = plans.filter(
      (p) => p.businessCategory === "ALL" || p.businessCategory === vertical
    );
    return matched.length > 0 ? matched : plans;
  }, [plans, catFilter, vertical]);

  const handleRequestUpgrade = async (plan: PublicPlan) => {
    setRequestingId(plan.id);
    setRequestedMsg(null);
    try {
      const res = await fetch("/api/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: plan.id, billingCycle }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setRequestedMsg(
          data.message || `Upgrade request submitted for ${plan.name}.`
        );
      }
    } finally {
      setRequestingId(null);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <div
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs animate-in fade-in duration-200"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-5xl max-h-[90vh] rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 fade-in duration-200">
        {/* Clean Light Native Header */}
        <div className="bg-slate-50/80 px-6 py-5 sm:px-7 flex items-start justify-between gap-4 border-b border-slate-200/80">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200/70 text-[#6730e3] text-[10.5px] font-bold uppercase tracking-wider">
                Plans &amp; Pricing
              </span>
              <span className="text-xs text-slate-500">
                Current: <strong className="text-slate-800">{currentPlanName}</strong>
                {invoiceLimitMonthly > 0 && (
                  <span className="ml-2">
                    · {invoicesUsedMonth}/{invoiceLimitMonthly} invoices this month
                  </span>
                )}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight mt-1.5">
              {lockedFeatureLabel
                ? `Upgrade to unlock ${lockedFeatureLabel}`
                : "Choose the right plan for your business"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center transition cursor-pointer shrink-0"
            aria-label="Close upgrade modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Controls Bar */}
        <div className="px-6 py-3 bg-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <GlideTabs
            activeId={billingCycle}
            onChange={setBillingCycle}
            tabs={[
              { id: "monthly", label: "Monthly" },
              { id: "yearly", label: "Yearly", badge: "Save 20%" },
            ]}
          />
          <GlideTabs
            activeId={catFilter}
            onChange={setCatFilter}
            tabs={[
              { id: "recommended", label: "For Your Business" },
              { id: "all", label: "All Categories" },
            ]}
          />
        </div>

        {/* Plans Grid */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 bg-[#f8fafc] space-y-5">
          {requestedMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-800 flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{requestedMsg}</span>
            </div>
          )}

          <SkeletonHandoff
            loading={loading}
            skeleton={
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-80 rounded-2xl bg-slate-200/70" />
                ))}
              </div>
            }
          >
            {visiblePlans.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                No active subscription plans configured yet. Contact your administrator.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {visiblePlans.map((plan, idx) => {
                  const isFeatured = idx === 1 || (visiblePlans.length === 1 && idx === 0);
                  const price = billingCycle === "yearly" ? plan.priceYearly : plan.priceMonthly;
                  const catLabel =
                    BUSINESS_CATEGORIES.find((c) => c.id === plan.businessCategory)?.label ||
                    "All Categories";

                  return (
                    <TiltCard
                      key={plan.id}
                      className={`relative rounded-2xl p-5 flex flex-col justify-between bg-white border transition-all ${
                        isFeatured
                          ? "border-[#6730e3] ring-2 ring-[#6730e3]/10 shadow-md"
                          : "border-slate-200/80 shadow-xs hover:shadow-md"
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold">
                                {catLabel}
                              </span>
                              {isFeatured && (
                                <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-[#6730e3] text-[10px] font-bold">
                                  Recommended
                                </span>
                              )}
                            </div>
                            <h3 className="text-base font-extrabold text-slate-900 mt-2">
                              {plan.name}
                            </h3>
                          </div>
                          <LiquidHeart
                            active={likedIds.has(plan.id)}
                            onToggle={() =>
                              setLikedIds((prev) => {
                                const next = new Set(prev);
                                if (next.has(plan.id)) next.delete(plan.id);
                                else next.add(plan.id);
                                return next;
                              })
                            }
                          />
                        </div>

                        <div className="pb-4 border-b border-slate-100">
                          <div className="flex items-baseline gap-1">
                            <RollingNumber
                              value={price}
                              prefix="₹"
                              className="text-3xl font-extrabold text-slate-900"
                            />
                            <span className="text-xs font-medium text-slate-400">
                              /{billingCycle === "yearly" ? "year" : "month"}
                            </span>
                          </div>
                          <div className="mt-2.5 flex flex-wrap gap-3 text-[11px] font-semibold text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <FileText className="w-3 h-3 text-slate-400" />
                              {billingCycle === "yearly"
                                ? plan.invoiceLimitYearly > 0
                                  ? `${plan.invoiceLimitYearly} invoices/yr`
                                  : "Unlimited invoices/yr"
                                : plan.invoiceLimitMonthly > 0
                                ? `${plan.invoiceLimitMonthly} invoices/mo`
                                : "Unlimited invoices/mo"}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Users className="w-3 h-3 text-slate-400" />
                              {plan.maxUsers > 0 ? `${plan.maxUsers} users` : "Unlimited users"}
                            </span>
                          </div>
                        </div>

                        <ul className="py-4 space-y-2 text-xs text-slate-600">
                          {(plan.serviceKeys.length > 0
                            ? PLATFORM_SERVICES.filter((s) => plan.serviceKeys.includes(s.key)).map(
                                (s) => s.label
                              )
                            : plan.features
                          )
                            .slice(0, 7)
                            .map((feat, i) => (
                              <li key={i} className="flex items-center gap-2">
                                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span>{feat}</span>
                              </li>
                            ))}
                        </ul>
                      </div>

                      <ProgressButton
                        loading={requestingId === plan.id}
                        onClick={() => handleRequestUpgrade(plan)}
                        idleLabel={`Choose ${plan.name}`}
                        loadingLabel="Submitting..."
                        className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold ${HAPTIC_DETENT_CLASS} ${
                          isFeatured
                            ? "bg-[#6730e3] hover:bg-[#5a25d1] text-white shadow-sm"
                            : "bg-slate-900 hover:bg-[#6730e3] text-white"
                        }`}
                      />
                    </TiltCard>
                  );
                })}
              </div>
            )}
          </SkeletonHandoff>
        </div>
      </div>
    </div>
  );
}
