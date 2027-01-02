"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CheckCircle2, Users, FileText, X, Tag, AlertCircle } from "lucide-react";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (resp: { error?: { description?: string } }) => void) => void;
    };
  }
}

let razorpayScriptPromise: Promise<boolean> | null = null;
function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  }
  return razorpayScriptPromise;
}
import {
  BUSINESS_CATEGORIES,
  getServicesForVertical,
  parseBusinessCategories,
  planMatchesCategory,
} from "@/lib/entitlements";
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
  durationDays?: number;
  invoiceLimitMonthly: number;
  invoiceLimitYearly: number;
  maxUsers: number;
}

interface CurrentSubInfo {
  planId: string | null;
  planName: string;
  priceMonthly: number;
  status: string;
  isFreePlan: boolean;
  isTrialExpired: boolean;
  trialDaysRemaining: number | null;
}

interface AppliedCoupon {
  code: string;
  discountType: "PERCENT" | "FLAT";
  discountValue: number;
  targetCategories?: string;
  targetPlanIds?: string;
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
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState<PublicPlan[]>([]);
  const [currentSub, setCurrentSub] = useState<CurrentSubInfo | null>(null);
  const [vertical, setVertical] = useState("other");
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("yearly");
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [requestingId, setRequestingId] = useState<string | null>(null);
  const [requestedMsg, setRequestedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch("/api/plans", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d) {
          setPlans(d.plans || []);
          setVertical(d.businessVertical || "other");
          setCurrentSub(d.currentSubscription || null);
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
    let list = plans.filter((p) => planMatchesCategory(p.businessCategory, vertical));
    if (currentSub?.isTrialExpired) {
      list = list.filter((p) => p.priceMonthly > 0 || p.priceYearly > 0);
    }
    return list;
  }, [plans, vertical, currentSub?.isTrialExpired]);

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    setApplyingCoupon(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/plans/coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponInput.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAppliedCoupon(null);
        setErrorMsg(data.error || "Invalid coupon code");
        return;
      }
      setAppliedCoupon(data.coupon);
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleRequestUpgrade = async (plan: PublicPlan) => {
    setRequestingId(plan.id);
    setRequestedMsg(null);
    setErrorMsg(null);
    try {
      const effectiveCycle =
        plan.durationDays === 365 || (billingCycle === "yearly" && plan.priceYearly > 0)
          ? "yearly"
          : "monthly";
      const res = await fetch("/api/payments/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: plan.id,
          billingCycle: effectiveCycle,
          couponCode: appliedCoupon?.code || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Could not initiate payment.");
        setRequestingId(null);
        return;
      }

      if (data.freeActivation) {
        setRequestedMsg(data.message || `${plan.name} is now active!`);
        setRequestingId(null);
        const refreshed = await fetch("/api/plans", { cache: "no-store" }).then((r) =>
          r.ok ? r.json() : null
        );
        if (refreshed) {
          setPlans(refreshed.plans || []);
          setCurrentSub(refreshed.currentSubscription || null);
        }
        router.refresh();
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setErrorMsg("Could not load Razorpay Checkout. Please check your internet connection.");
        setRequestingId(null);
        return;
      }

      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency || "INR",
        name: "InvoiceDotCom (IDC)",
        description: `${plan.name} (${effectiveCycle === "yearly" ? "Yearly" : `${plan.durationDays || 30} Days`})`,
        order_id: data.orderId,
        prefill: data.prefill || {},
        theme: { color: "#6730e3" },
        modal: {
          ondismiss: () => {
            setRequestingId(null);
          },
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...response,
                planId: plan.id,
                billingCycle: effectiveCycle,
                couponCode: appliedCoupon?.code || undefined,
              }),
            });
            const verifyData = await verifyRes.json().catch(() => ({}));
            if (!verifyRes.ok) {
              setErrorMsg(verifyData.error || "Payment verification failed.");
              return;
            }
            setRequestedMsg(verifyData.message || `${plan.name} is now active!`);
            const refreshed = await fetch("/api/plans", { cache: "no-store" }).then((r) =>
              r.ok ? r.json() : null
            );
            if (refreshed) {
              setPlans(refreshed.plans || []);
              setCurrentSub(refreshed.currentSubscription || null);
            }
            router.refresh();
          } finally {
            setRequestingId(null);
          }
        },
      });

      rzp.on("payment.failed", (resp) => {
        setErrorMsg(resp?.error?.description || "Payment failed. Please try again.");
        setRequestingId(null);
      });

      rzp.open();
    } catch {
      setErrorMsg("Failed to start Razorpay checkout.");
      setRequestingId(null);
    }
  };

  if (!open) return null;

  const activePlanName = currentSub?.planName || currentPlanName;
  const activePriceMonthly = currentSub?.priceMonthly ?? 0;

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
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200/70 text-[#6730e3] text-[10.5px] font-bold uppercase tracking-wider">
                Plans &amp; Pricing
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                Current Plan: {activePlanName}
                {currentSub?.isFreePlan && currentSub.trialDaysRemaining !== null && (
                  <span className="text-[10.5px] font-semibold">
                    ({currentSub.isTrialExpired ? "Expired" : `${currentSub.trialDaysRemaining}d left`})
                  </span>
                )}
              </span>
              {invoiceLimitMonthly > 0 && (
                <span className="text-xs text-slate-500">
                  {invoicesUsedMonth}/{invoiceLimitMonthly} invoices this month
                </span>
              )}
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
          <div className="flex flex-wrap items-center gap-3">
            <GlideTabs
              activeId={billingCycle}
              onChange={setBillingCycle}
              tabs={[
                { id: "monthly", label: "Monthly" },
                { id: "yearly", label: "Yearly", badge: "Save 20%" },
              ]}
            />
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200/80 text-[11px] font-bold text-slate-700">
              {BUSINESS_CATEGORIES.find((c) => c.id === vertical)?.label || "Your Business"}
            </span>
          </div>

          {/* Promo Coupon Input */}
          <div className="flex items-center gap-1.5">
            <div className="relative">
              <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={couponInput}
                onChange={(e) => {
                  const val = e.target.value.toUpperCase();
                  setCouponInput(val);
                  if (appliedCoupon && val.trim() !== appliedCoupon.code) {
                    setAppliedCoupon(null);
                  }
                }}
                placeholder="Promo code"
                className="h-8.5 w-32 pl-8 pr-6 rounded-lg border border-slate-200 text-xs font-bold uppercase focus:outline-none focus:border-[#6730e3]"
              />
              {(couponInput || appliedCoupon) && (
                <button
                  type="button"
                  onClick={() => {
                    setCouponInput("");
                    setAppliedCoupon(null);
                  }}
                  title="Remove coupon"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-600 text-xs font-extrabold cursor-pointer"
                >
                  ×
                </button>
              )}
            </div>
            <button
              type="button"
              disabled={applyingCoupon || !couponInput.trim()}
              onClick={() => void handleApplyCoupon()}
              className="h-8.5 px-3 rounded-lg bg-slate-900 hover:bg-[#6730e3] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              {applyingCoupon ? "..." : "Apply"}
            </button>
          </div>
        </div>

        {/* Plans Grid */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 bg-[#f8fafc] space-y-5">
          {currentSub?.isTrialExpired && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs sm:text-sm font-semibold text-amber-900 flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Your 1-month Free Plan has expired. Choose a paid subscription plan below to unlock your workspace.
              </span>
            </div>
          )}

          {requestedMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-800 flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{requestedMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm font-semibold text-rose-700 flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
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
                No active subscription plans configured for your category yet. Contact your administrator.
              </div>
            ) : (
              <div
                className={`grid gap-5 ${
                  visiblePlans.length === 1
                    ? "grid-cols-1 max-w-md mx-auto"
                    : visiblePlans.length === 2
                    ? "grid-cols-1 md:grid-cols-2 max-w-3xl mx-auto"
                    : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
                }`}
              >
                {visiblePlans.map((plan, idx) => {
                  const isCurrent =
                    Boolean(currentSub?.planId && plan.id === currentSub.planId) ||
                    (!currentSub?.planId && plan.priceMonthly === 0);
                  const isActiveCurrent = isCurrent && !currentSub?.isTrialExpired;
                  const isUpgrade =
                    plan.priceMonthly > activePriceMonthly ||
                    (isCurrent && Boolean(currentSub?.isTrialExpired));

                  const isFeatured =
                    !isActiveCurrent &&
                    (isUpgrade || idx === 1 || (visiblePlans.length === 1 && idx === 0));

                  const isYearlyPlan = plan.durationDays === 365 || (billingCycle === "yearly" && plan.priceYearly > 0);
                  const rawPrice = isYearlyPlan ? (plan.priceYearly || plan.priceMonthly) : plan.priceMonthly;
                  const couponAllowedForPlan =
                    Boolean(appliedCoupon) &&
                    (!appliedCoupon?.targetPlanIds ||
                      appliedCoupon.targetPlanIds === "ALL" ||
                      appliedCoupon.targetPlanIds
                        .split(",")
                        .map((s) => s.trim())
                        .includes(plan.id));
                  const discount =
                    appliedCoupon && couponAllowedForPlan && rawPrice > 0
                      ? appliedCoupon.discountType === "PERCENT"
                        ? Math.round((rawPrice * appliedCoupon.discountValue) / 100)
                        : Math.min(rawPrice, appliedCoupon.discountValue)
                      : 0;
                  const finalPrice = Math.max(0, rawPrice - discount);

                  const parsedCats = parseBusinessCategories(plan.businessCategory);
                  const catLabel = parsedCats.includes("ALL")
                    ? "All Business Categories"
                    : parsedCats
                        .map((id) => BUSINESS_CATEGORIES.find((c) => c.id === id)?.label || id)
                        .join(", ");

                  return (
                    <TiltCard
                      key={plan.id}
                      className={`relative rounded-2xl p-5 flex flex-col justify-between bg-white border transition-all ${
                        isActiveCurrent
                          ? "border-emerald-500 ring-2 ring-emerald-500/15 shadow-md"
                          : isFeatured
                          ? "border-[#6730e3] ring-2 ring-[#6730e3]/10 shadow-md"
                          : "border-slate-200/80 shadow-xs hover:shadow-md"
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {isCurrent && (
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                                    currentSub?.isTrialExpired
                                      ? "bg-rose-100 text-rose-700"
                                      : "bg-emerald-100 text-emerald-800"
                                  }`}
                                >
                                  {currentSub?.isTrialExpired ? "Current (Expired)" : "Current Plan"}
                                </span>
                              )}
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold">
                                {catLabel}
                              </span>
                              {!isCurrent && isUpgrade && (
                                <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-[#6730e3] text-[10px] font-bold">
                                  Upgrade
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
                          <div className="flex items-baseline gap-2">
                            <RollingNumber
                              value={finalPrice}
                              prefix="₹"
                              className="text-3xl font-extrabold text-slate-900"
                            />
                            {discount > 0 && (
                              <span className="text-sm font-bold text-slate-400 line-through">
                                ₹{rawPrice}
                              </span>
                            )}
                            <span className="text-xs font-medium text-slate-400">
                              /
                              {isYearlyPlan
                                ? "year"
                                : plan.durationDays === 90
                                ? "3 months"
                                : plan.durationDays === 180
                                ? "6 months"
                                : "month"}
                            </span>
                          </div>
                          {appliedCoupon && rawPrice > 0 && (
                            <div className="mt-1">
                              {couponAllowedForPlan ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                                  ✓ {appliedCoupon.code} works here (-₹{discount})
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[10px] font-semibold">
                                  {appliedCoupon.code} does not apply to this plan
                                </span>
                              )}
                            </div>
                          )}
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
                            ? getServicesForVertical(vertical)
                                .filter((s) => plan.serviceKeys.includes(s.key))
                                .map((s) => s.label)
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

                      {isActiveCurrent ? (
                        <button
                          type="button"
                          disabled
                          className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default"
                        >
                          ✓ Active Current Plan
                        </button>
                      ) : (
                        <ProgressButton
                          loading={requestingId === plan.id}
                          onClick={() => handleRequestUpgrade(plan)}
                          idleLabel={
                            isCurrent && currentSub?.isTrialExpired
                              ? `Renew ${plan.name}`
                              : isUpgrade
                              ? `Pay & Upgrade to ${plan.name}`
                              : `Switch to ${plan.name}`
                          }
                          loadingLabel="Processing..."
                          className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold ${HAPTIC_DETENT_CLASS} ${
                            isFeatured
                              ? "bg-[#6730e3] hover:bg-[#5a25d1] text-white shadow-sm"
                              : "bg-slate-900 hover:bg-[#6730e3] text-white"
                          }`}
                        />
                      )}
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
