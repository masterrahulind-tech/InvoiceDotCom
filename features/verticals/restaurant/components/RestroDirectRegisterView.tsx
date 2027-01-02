"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChefHat,
  Crown,
  Eye,
  EyeOff,
  Gift,
  Loader2,
  Nfc,
  Receipt,
  ShieldCheck,
  UtensilsCrossed,
} from "lucide-react";
import { GoogleAuthButton, AuthDivider } from "@/features/auth/components/AuthShell";
import { INDIAN_STATES, parseGstinDetails } from "@/lib/india-states";
import { loadRazorpayScript } from "@/lib/razorpay-client";

export interface PublicPlanOption {
  id: string;
  name: string;
  priceMonthly: number;
  priceYearly: number;
  durationDays?: number;
  features: string[];
}

interface Props {
  plans: PublicPlanOption[];
  loggedInUser: {
    name: string;
    identifier: string;
  } | null;
}

const OUTLET_TYPES = [
  "Fine Dining / Family Restaurant",
  "Cafe & Coffee Shop",
  "QSR / Fast Food",
  "Cloud Kitchen",
  "Bakery & Sweets",
  "Dhaba / Food Court",
];

export function RestroDirectRegisterView({ plans, loggedInUser }: Props) {
  const router = useRouter();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // Account fields (when not already signed in)
  const [fullName, setFullName] = useState(loggedInUser?.name || "");
  const [identifier, setIdentifier] = useState(loggedInUser?.identifier || "");
  const [password, setPassword] = useState("");

  // Restaurant fields
  const [restaurantName, setRestaurantName] = useState("");
  const [outletType, setOutletType] = useState(OUTLET_TYPES[0]);
  const [gstStatus, setGstStatus] = useState<"unregistered" | "registered" | "composition">(
    "unregistered"
  );
  const [gstin, setGstin] = useState("");
  const [stateCode, setStateCode] = useState("27");
  const [fssaiNumber, setFssaiNumber] = useState("");
  const [upiId, setUpiId] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  // Plan selection & coupon
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [selectedPlanId, setSelectedPlanId] = useState<string>(plans[0]?.id || "free");
  const [couponInput, setCouponInput] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountType: "PERCENT" | "FLAT";
    discountValue: number;
    targetPlanIds?: string;
  } | null>(null);

  const handleGstinChange = (raw: string) => {
    const upper = raw.toUpperCase();
    setGstin(upper);
    const parsed = parseGstinDetails(upper);
    if (parsed.stateCode) {
      setStateCode(parsed.stateCode);
    }
  };

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || plans[0];
  const selectedIsYearly =
    selectedPlan &&
    (selectedPlan.durationDays === 365 ||
      (billingCycle === "yearly" && selectedPlan.priceYearly > 0));
  const selectedRawPrice = selectedPlan
    ? selectedIsYearly
      ? selectedPlan.priceYearly || selectedPlan.priceMonthly
      : selectedPlan.priceMonthly
    : 0;
  const selectedCouponAllowed =
    Boolean(appliedCoupon) &&
    selectedPlan &&
    (!appliedCoupon?.targetPlanIds ||
      appliedCoupon.targetPlanIds === "ALL" ||
      appliedCoupon.targetPlanIds.split(",").map((s) => s.trim()).includes(selectedPlan.id));
  const selectedDiscount =
    appliedCoupon && selectedCouponAllowed && selectedRawPrice > 0
      ? appliedCoupon.discountType === "PERCENT"
        ? Math.round((selectedRawPrice * appliedCoupon.discountValue) / 100)
        : Math.min(selectedRawPrice, appliedCoupon.discountValue)
      : 0;
  const selectedPrice = Math.max(0, selectedRawPrice - selectedDiscount);

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    setApplyingCoupon(true);
    setError(null);
    try {
      const res = await fetch("/api/plans/coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponInput.trim(), vertical: "restaurant" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAppliedCoupon(null);
        setError(data.error || "Invalid coupon code");
        return;
      }
      setAppliedCoupon(data.coupon);
    } finally {
      setApplyingCoupon(false);
    }
  };

  const completeRegistration = async (paymentProof?: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => {
    const res = await fetch("/api/restro-pos/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(loggedInUser
          ? {}
          : {
              fullName: fullName.trim(),
              identifier: identifier.trim(),
              password,
            }),
        restaurantName: restaurantName.trim(),
        outletType,
        gstStatus,
        gstin: gstStatus !== "unregistered" ? gstin.trim() || null : null,
        stateCode,
        fssaiNumber: fssaiNumber.trim() || null,
        upiId: upiId.trim() || null,
        phone: phone.trim() || null,
        address: address.trim() || null,
        planId: selectedPlanId,
        billingCycle,
        couponCode: selectedCouponAllowed ? appliedCoupon?.code : undefined,
        ...(paymentProof || {}),
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Registration failed. Please verify your details.");
      if (res.status === 409 || data.alreadyRegistered) {
        const target = `/login?identifier=${encodeURIComponent(identifier.trim())}&notice=already_registered`;
        window.setTimeout(() => {
          router.replace(target);
        }, 900);
      }
      setSubmitting(false);
      return;
    }

    router.push(data.redirectTo || "/dashboard");
    router.refresh();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (selectedPrice <= 0) {
        await completeRegistration();
        return;
      }

      const orderRes = await fetch("/api/payments/razorpay/register-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: selectedPlanId,
          billingCycle,
          identifier: loggedInUser ? loggedInUser.identifier : identifier.trim(),
          businessName: restaurantName.trim(),
          vertical: "restaurant",
          fullName: loggedInUser ? loggedInUser.name : fullName.trim(),
          phone: phone.trim(),
          couponCode: selectedCouponAllowed ? appliedCoupon?.code : undefined,
        }),
      });
      const orderData = await orderRes.json().catch(() => ({}));
      if (!orderRes.ok) {
        setError(orderData.error || "Could not initiate payment.");
        if (orderRes.status === 409 || orderData.alreadyRegistered) {
          const target = `/login?identifier=${encodeURIComponent(identifier.trim())}&notice=already_registered`;
          window.setTimeout(() => router.replace(target), 900);
        }
        setSubmitting(false);
        return;
      }

      if (orderData.freeActivation) {
        await completeRegistration();
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setError("Could not load Razorpay Checkout. Please check your internet connection.");
        setSubmitting(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "InvoiceDotCom (IDC)",
        description: `${orderData.planName} — ${restaurantName.trim()}`,
        order_id: orderData.orderId,
        prefill: orderData.prefill || {},
        theme: { color: "#4f28c9" },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
          },
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await completeRegistration(response);
          } catch {
            setError("Payment succeeded but registration failed. Contact support.");
            setSubmitting(false);
          }
        },
      });

      rzp.on("payment.failed", (resp) => {
        setError(resp?.error?.description || "Payment failed. Please try again.");
        setSubmitting(false);
      });

      rzp.open();
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#f7f6f2] flex flex-col lg:flex-row">
      {/* Left Royal Obsidian & Gold Showcase */}
      <aside className="w-full lg:w-[400px] xl:w-[430px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-gradient-to-br from-[#100f23] via-[#1c1642] to-[#311b92] text-white p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#c99b3b]/20 blur-[90px]" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-[#4f28c9]/35 blur-[90px]" />

        <div className="relative z-10 space-y-6">
          <div className="flex items-center justify-between gap-2">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#161332] to-[#4f28c9] border border-[#c99b3b]/50 text-[#f3d893] flex items-center justify-center shadow-lg">
                <Crown className="w-5 h-5" />
              </span>
              <div>
                <div className="font-heading text-lg font-extrabold tracking-tight leading-none">
                  Invoice<span className="font-normal text-[#f3d893]">DotCom</span>
                </div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#d4a84b] mt-1">
                  IDC Restaurant OS
                </div>
              </div>
            </Link>
            <Link
              href="/login?redirect=/restro-pos/register"
              className="text-xs font-bold text-[#f3d893] hover:underline"
            >
              Sign In
            </Link>
          </div>

          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#c99b3b]/20 border border-[#c99b3b]/40 text-[#f3d893] text-[10px] font-extrabold uppercase tracking-wider">
              <UtensilsCrossed className="w-3.5 h-3.5" /> Direct Restro POS Setup
            </span>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold leading-tight">
              Launch your Royal Restaurant POS in 60 seconds.
            </h1>
            <p className="text-xs sm:text-sm text-indigo-100/80 leading-relaxed">
              No industry maze — enter your outlet details, pick your plan, and start punching tables &amp; KOTs immediately.
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            {[
              { icon: Receipt, text: "Fast Split-Screen POS, Parallel Bills & 58mm/80mm Thermal Print" },
              { icon: ChefHat, text: "Live Kitchen Display (KDS), Multi-Round KOT & Cooking Notes" },
              { icon: Gift, text: "Automatic Loyalty Points, Best Seller Tags & Photo Menu" },
              { icon: Nfc, text: "NFC / QR Table Cards with 4–5★ Google Review Funnel" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.text}
                  className="flex items-start gap-2.5 p-3 rounded-2xl bg-white/[0.06] border border-white/10"
                >
                  <Icon className="w-4 h-4 text-[#f3d893] shrink-0 mt-0.5" />
                  <span className="text-indigo-100/90 leading-snug">{item.text}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 hidden lg:flex items-center gap-2 pt-4 border-t border-white/10 text-[11px] text-indigo-200/80">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Isolated tenant database · GST &amp; FSSAI ready · Cancel anytime</span>
        </div>
      </aside>

      {/* Right Direct Registration + Subscription Form */}
      <main className="flex-1 p-4 sm:p-8 lg:p-10 flex justify-center overflow-y-auto">
        <div className="w-full max-w-3xl space-y-6">
          <div className="bg-white rounded-3xl border border-[#e6e0d4] shadow-xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#ece7dc]">
              <div>
                <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-[#100f23]">
                  Restaurant POS Registration
                </h2>
                <p className="text-xs text-[#7a7468] mt-0.5">
                  Direct onboarding for Restaurants, Cafes, QSRs &amp; Cloud Kitchens
                </p>
              </div>
              {loggedInUser ? (
                <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                  Signed in as {loggedInUser.name}
                </span>
              ) : null}
            </div>

            {!loggedInUser && (
              <div>
                <GoogleAuthButton
                  label="Continue with Google for Restro POS"
                  redirect="/restro-pos/register"
                  mode="signup"
                  loading={googleLoading}
                  onClickStart={() => setGoogleLoading(true)}
                />
                <AuthDivider label="or register directly with email or phone" />
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Section 1: Owner Account (if not logged in) */}
              {!loggedInUser && (
                <div className="space-y-3.5">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#4f28c9]">
                    1. Owner Account
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[11px] font-bold text-[#5a5449] mb-1">
                        Full Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        required
                        type="text"
                        placeholder="e.g. Rahul Raj"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full h-10 px-3.5 rounded-xl border border-[#dfd9cb] text-sm font-semibold focus:border-[#4f28c9] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#5a5449] mb-1">
                        Email or Mobile <span className="text-rose-500">*</span>
                      </label>
                      <input
                        required
                        type="text"
                        placeholder="owner@restaurant.com or 9876543210"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        className="w-full h-10 px-3.5 rounded-xl border border-[#dfd9cb] text-sm font-semibold focus:border-[#4f28c9] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#5a5449] mb-1">
                      Create Password (8+ chars) <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        required
                        minLength={8}
                        type={showPassword ? "text" : "password"}
                        placeholder="Minimum 8 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full h-10 px-3.5 pr-10 rounded-xl border border-[#dfd9cb] text-sm font-semibold focus:border-[#4f28c9] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7a7468] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Section 2: Outlet Details */}
              <div className="space-y-3.5">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#4f28c9]">
                  {loggedInUser ? "1. Restaurant & Outlet Details" : "2. Restaurant & Outlet Details"}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-bold text-[#5a5449] mb-1">
                      Restaurant / Cafe Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      required
                      type="text"
                      placeholder="e.g. Zayka Food"
                      value={restaurantName}
                      onChange={(e) => setRestaurantName(e.target.value)}
                      className="w-full h-10 px-3.5 rounded-xl border border-[#dfd9cb] text-sm font-bold text-[#100f23] focus:border-[#4f28c9] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#5a5449] mb-1">
                      Outlet Type
                    </label>
                    <select
                      value={outletType}
                      onChange={(e) => setOutletType(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-[#dfd9cb] bg-white text-xs font-bold text-[#100f23]"
                    >
                      {OUTLET_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* GST Status Pills */}
                <div>
                  <label className="block text-[11px] font-bold text-[#5a5449] mb-1.5">
                    GST Registration Status
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(
                      [
                        { id: "unregistered", label: "No GST (0%)" },
                        { id: "registered", label: "GST Regular (5%)" },
                        { id: "composition", label: "Composition (1%)" },
                      ] as const
                    ).map((g) => (
                      <button
                        type="button"
                        key={g.id}
                        onClick={() => setGstStatus(g.id)}
                        className={`h-9.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                          gstStatus === g.id
                            ? "bg-[#100f23] text-[#f3d893] border-[#100f23]"
                            : "bg-white border-[#dfd9cb] text-[#5a5449] hover:border-[#4f28c9]"
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {gstStatus !== "unregistered" && (
                    <div>
                      <label className="block text-[11px] font-bold text-[#5a5449] mb-1">
                        GSTIN (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="27AAACG0000A1Z2"
                        value={gstin}
                        onChange={(e) => handleGstinChange(e.target.value)}
                        className="w-full h-9.5 px-3 rounded-xl border border-[#dfd9cb] text-xs font-mono uppercase focus:border-[#4f28c9] focus:outline-none"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-[11px] font-bold text-[#5a5449] mb-1">
                      State
                    </label>
                    <select
                      value={stateCode}
                      onChange={(e) => setStateCode(e.target.value)}
                      className="w-full h-9.5 px-2.5 rounded-xl border border-[#dfd9cb] bg-white text-xs font-bold"
                    >
                      {INDIAN_STATES.map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.code} - {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#5a5449] mb-1">
                      FSSAI No (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="14-digit FSSAI"
                      value={fssaiNumber}
                      onChange={(e) => setFssaiNumber(e.target.value)}
                      className="w-full h-9.5 px-3 rounded-xl border border-[#dfd9cb] text-xs font-semibold focus:border-[#4f28c9] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#5a5449] mb-1">
                      Outlet UPI ID (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="zayka@okaxis"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="w-full h-9.5 px-3 rounded-xl border border-[#dfd9cb] text-xs font-semibold focus:border-[#4f28c9] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="tel"
                    placeholder="Outlet contact phone (for bills)"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-9.5 px-3 rounded-xl border border-[#dfd9cb] text-xs font-semibold focus:border-[#4f28c9] focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Outlet city / street address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="h-9.5 px-3 rounded-xl border border-[#dfd9cb] text-xs font-semibold focus:border-[#4f28c9] focus:outline-none"
                  />
                </div>
              </div>

              {/* Section 3: Subscription Plan */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#4f28c9]">
                    {loggedInUser ? "2. Choose Subscription Plan" : "3. Choose Subscription Plan"}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1">
                      <div className="relative">
                        <input
                          type="text"
                          value={couponInput}
                          onChange={(e) => {
                            const val = e.target.value.toUpperCase();
                            setCouponInput(val);
                            if (appliedCoupon && val.trim() !== appliedCoupon.code) {
                              setAppliedCoupon(null);
                            }
                          }}
                          placeholder="Promo code"
                          className="h-8 w-28 px-2.5 pr-6 rounded-lg border border-[#dfd9cb] text-[11px] font-bold uppercase focus:border-[#4f28c9] focus:outline-none"
                        />
                        {(couponInput || appliedCoupon) && (
                          <button
                            type="button"
                            onClick={() => {
                              setCouponInput("");
                              setAppliedCoupon(null);
                            }}
                            title="Remove coupon"
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-600 text-xs font-extrabold cursor-pointer"
                          >
                            ×
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={applyingCoupon || !couponInput.trim()}
                        onClick={() => void handleApplyCoupon()}
                        className="h-8 px-2.5 rounded-lg bg-[#100f23] text-[#f3d893] text-[11px] font-bold cursor-pointer disabled:opacity-60"
                      >
                        {applyingCoupon ? "..." : "Apply"}
                      </button>
                    </div>
                    <div className="inline-flex p-0.5 rounded-xl bg-[#f3f0e9] border border-[#e6e0d4] text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setBillingCycle("monthly")}
                      className={`px-3 py-1 rounded-lg cursor-pointer ${
                        billingCycle === "monthly" ? "bg-[#100f23] text-[#f3d893]" : "text-[#5a5449]"
                      }`}
                    >
                      Monthly
                    </button>
                    <button
                      type="button"
                      onClick={() => setBillingCycle("yearly")}
                      className={`px-3 py-1 rounded-lg cursor-pointer ${
                        billingCycle === "yearly" ? "bg-[#100f23] text-[#f3d893]" : "text-[#5a5449]"
                      }`}
                    >
                      Yearly
                    </button>
                    </div>
                  </div>
                </div>

                <div
                  className={`grid gap-3.5 ${
                    plans.length === 1
                      ? "grid-cols-1"
                      : plans.length === 3
                      ? "grid-cols-1 sm:grid-cols-3"
                      : plans.length >= 5
                      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                      : "grid-cols-1 sm:grid-cols-2"
                  }`}
                >
                  {plans.map((plan) => {
                    const selected = selectedPlanId === plan.id;
                    const isPaid = plan.priceMonthly > 0 || plan.priceYearly > 0;
                    const isYearlyPlan =
                      plan.durationDays === 365 ||
                      (billingCycle === "yearly" && plan.priceYearly > 0);
                    const rawPrice = isYearlyPlan
                      ? plan.priceYearly || plan.priceMonthly
                      : plan.priceMonthly;
                    const couponAllowed =
                      Boolean(appliedCoupon) &&
                      (!appliedCoupon?.targetPlanIds ||
                        appliedCoupon.targetPlanIds === "ALL" ||
                        appliedCoupon.targetPlanIds
                          .split(",")
                          .map((s) => s.trim())
                          .includes(plan.id));
                    const planDiscount =
                      appliedCoupon && couponAllowed && rawPrice > 0
                        ? appliedCoupon.discountType === "PERCENT"
                          ? Math.round((rawPrice * appliedCoupon.discountValue) / 100)
                          : Math.min(rawPrice, appliedCoupon.discountValue)
                        : 0;
                    const price = Math.max(0, rawPrice - planDiscount);
                    const durationBadge = !isPaid
                      ? "1 Month Free"
                      : isYearlyPlan
                      ? "1 Year"
                      : plan.durationDays === 180
                      ? "6 Months"
                      : plan.durationDays === 90
                      ? "3 Months"
                      : "Monthly";
                    const unitLabel = !isPaid
                      ? "1 mo free"
                      : isYearlyPlan
                      ? "yr"
                      : plan.durationDays === 180
                      ? "6 mo"
                      : plan.durationDays === 90
                      ? "3 mo"
                      : "mo";
                    return (
                      <button
                        type="button"
                        key={plan.id}
                        onClick={() => setSelectedPlanId(plan.id)}
                        className={`p-4 rounded-2xl border-2 text-left transition cursor-pointer flex flex-col justify-between ${
                          selected
                            ? isPaid
                              ? "border-[#c99b3b] bg-gradient-to-br from-[#100f23] via-[#1c1642] to-[#311b92] text-white shadow-lg"
                              : "border-[#4f28c9] bg-[#f6f3ff] text-[#100f23]"
                            : "border-[#e6e0d4] bg-white hover:border-[#c99b3b]"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-xs font-extrabold uppercase tracking-wider ${
                                selected && isPaid ? "text-[#f3d893]" : "text-[#4f28c9]"
                              }`}
                            >
                              {plan.name}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap shrink-0 ${
                                !isPaid
                                  ? "bg-emerald-100 text-emerald-800"
                                  : selected
                                  ? "bg-[#c99b3b]/25 text-[#f3d893]"
                                  : "bg-[#faf3e0] text-[#8a6510]"
                              }`}
                            >
                              {durationBadge}
                            </span>
                          </div>
                          <div className="font-heading text-2xl font-extrabold mt-1.5">
                            ₹{price.toLocaleString("en-IN")}
                            {planDiscount > 0 && (
                              <span className="text-xs font-bold line-through opacity-60 ml-1.5">
                                ₹{rawPrice.toLocaleString("en-IN")}
                              </span>
                            )}
                            <span
                              className={`text-xs font-semibold ml-1 ${
                                selected && isPaid ? "text-indigo-200" : "text-[#7a7468]"
                              }`}
                            >
                              /{unitLabel}
                            </span>
                          </div>
                          {appliedCoupon && rawPrice > 0 && (
                            <div className="mt-1">
                              {couponAllowed ? (
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                    selected && isPaid
                                      ? "bg-emerald-400/20 text-emerald-200"
                                      : "bg-emerald-50 text-emerald-700"
                                  }`}
                                >
                                  ✓ {appliedCoupon.code} works here (-₹{planDiscount})
                                </span>
                              ) : (
                                <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[10px] font-semibold">
                                  {appliedCoupon.code} does not apply here
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <ul
                          className={`mt-3 space-y-1 text-[11.5px] ${
                            selected && isPaid ? "text-indigo-100/90" : "text-[#5a5449]"
                          }`}
                        >
                          {plan.features.slice(0, 4).map((feat) => (
                            <li key={feat} className="flex items-center gap-1.5">
                              <CheckCircle2
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  selected && isPaid ? "text-[#f3d893]" : "text-emerald-600"
                                }`}
                              />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" /> {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !restaurantName.trim()}
                className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#161332] via-[#3f229e] to-[#4f28c9] text-[#f7e3ab] text-sm font-extrabold shadow-xl hover:opacity-95 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer transition"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />{" "}
                    {selectedPrice > 0 ? "Processing Payment..." : "Creating Restaurant POS..."}
                  </>
                ) : selectedPrice > 0 ? (
                  <>
                    Pay ₹{selectedPrice.toLocaleString("en-IN")} &amp; Launch Restaurant POS{" "}
                    <ArrowRight className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    Launch My Restaurant POS <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <p className="text-center text-[11px] text-[#7a7468]">
                By registering, you agree to our{" "}
                <Link href="/terms" className="text-[#4f28c9] font-bold hover:underline">
                  Terms
                </Link>{" "}
                &amp;{" "}
                <Link href="/privacy-policy" className="text-[#4f28c9] font-bold hover:underline">
                  Privacy Policy
                </Link>
                .
              </p>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
