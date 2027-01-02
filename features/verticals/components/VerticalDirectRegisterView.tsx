"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Crown,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { GoogleAuthButton, AuthDivider } from "@/features/auth/components/AuthShell";
import { INDIAN_STATES, parseGstinDetails } from "@/lib/india-states";
import type { VerticalRegisterConfig } from "@/lib/vertical-register-config";

export interface VerticalPlanOption {
  id: string;
  name: string;
  priceMonthly: number;
  priceYearly: number;
  durationDays?: number;
  features: string[];
}

export function VerticalDirectRegisterView({
  config,
  plans,
  loggedInUser,
}: {
  config: VerticalRegisterConfig;
  plans: VerticalPlanOption[];
  loggedInUser: { name: string; identifier: string } | null;
}) {
  const router = useRouter();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const [fullName, setFullName] = useState(loggedInUser?.name || "");
  const [identifier, setIdentifier] = useState(loggedInUser?.identifier || "");
  const [password, setPassword] = useState("");

  const [businessName, setBusinessName] = useState("");
  const [entityType, setEntityType] = useState("individual");
  const [gstin, setGstin] = useState("");
  const [stateCode, setStateCode] = useState("27");
  const [upiId, setUpiId] = useState("");
  const [address, setAddress] = useState("");

  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [selectedPlanId, setSelectedPlanId] = useState<string>(plans[0]?.id || "free");

  const handleGstinChange = (raw: string) => {
    const upper = raw.toUpperCase();
    setGstin(upper);
    const parsed = parseGstinDetails(upper);
    if (parsed.stateCode) setStateCode(parsed.stateCode);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/register/${config.slug}`, {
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
          businessName: businessName.trim(),
          entityType,
          gstin: gstin.trim() || null,
          stateCode,
          upiId: upiId.trim() || null,
          address: address.trim() || null,
          planId: selectedPlanId,
          billingCycle,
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
        return;
      }

      router.push(data.redirectTo || "/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#f8fafc] flex flex-col lg:flex-row">
      {/* Left Brand Showcase */}
      <aside className="w-full lg:w-[400px] xl:w-[430px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-gradient-to-br from-[#1e0b4b] via-[#311b92] to-[#1d4ed8] text-white p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-fuchsia-500/25 blur-[90px]" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-cyan-400/20 blur-[90px]" />

        <div className="relative z-10 space-y-6">
          <Link href="/" className="inline-flex items-center gap-2.5 bg-white/95 px-3 py-1.5 rounded-xl shadow-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/invoicedotcom-logo.png" alt="InvoiceDotCom" className="h-8 w-auto object-contain" />
          </Link>

          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-indigo-100 text-[10.5px] font-bold uppercase tracking-wider">
              <Building2 className="w-3.5 h-3.5" /> {config.badge}
            </span>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold leading-tight">
              {config.title}
            </h1>
            <p className="text-xs sm:text-sm text-indigo-100/85 leading-relaxed">
              {config.subtitle}
            </p>
          </div>

          <div className="space-y-2.5 pt-2">
            {config.highlights.map((item) => (
              <div key={item} className="flex items-center gap-2.5 text-xs font-semibold text-white/95">
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 pt-6 border-t border-white/15 flex items-center justify-between text-[11px] text-indigo-100/80">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" /> 100% Isolated Tenant DB
          </span>
          <Link href="/login" className="font-bold text-white hover:underline">
            Already registered? Login →
          </Link>
        </div>
      </aside>

      {/* Right Direct Registration Form */}
      <main className="flex-1 p-5 sm:p-8 lg:p-12 overflow-y-auto">
        <div className="max-w-2xl mx-auto space-y-6">
          <div>
            <h2 className="font-heading text-2xl font-extrabold text-slate-900">
              Create your {config.title} workspace
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Direct setup — no extra category selection needed. Already have an account?{" "}
              <Link href="/login" className="font-bold text-[#6730e3] hover:underline">
                Sign in here
              </Link>
              .
            </p>
          </div>

          {!loggedInUser && (
            <div className="space-y-4">
              <GoogleAuthButton
                label="Continue with Google"
                redirect={`/register/${config.slug}`}
                mode="signup"
                loading={googleLoading}
                onClickStart={() => setGoogleLoading(true)}
              />
              <AuthDivider label="or register directly below" />
            </div>
          )}

          {error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {!loggedInUser && (
              <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  1. Owner Account
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Rajesh Kumar"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Email or Mobile *</label>
                    <input
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="owner@company.com or 9876543210"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Password (8+ chars) *</label>
                  <div className="relative">
                    <input
                      required
                      minLength={8}
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a strong password"
                      className="w-full h-10 px-3 pr-10 rounded-xl border border-slate-200 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </section>
            )}

            <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                2. Business Details
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {config.businessNameLabel}
                  </label>
                  <input
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder={config.businessNamePlaceholder}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Entity Type</label>
                  <select
                    value={entityType}
                    onChange={(e) => setEntityType(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="individual">Individual / Proprietorship</option>
                    <option value="registered">Registered (Pvt Ltd / LLP / Partnership)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">GSTIN (Optional)</label>
                  <input
                    value={gstin}
                    onChange={(e) => handleGstinChange(e.target.value)}
                    placeholder="27ABCDE1234F1Z5"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">State</label>
                  <select
                    value={stateCode}
                    onChange={(e) => setStateCode(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    {INDIAN_STATES.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">UPI ID (For QR Bills)</label>
                  <input
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="business@okaxis"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Address / City</label>
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Mumbai, Maharashtra"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>
            </section>

            {/* Plan Selector */}
            <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5 text-amber-500" /> 3. Choose Plan
                </h3>
                <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
                  {(["monthly", "yearly"] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setBillingCycle(c)}
                      className={`px-3 py-1 rounded-lg capitalize cursor-pointer ${
                        billingCycle === c ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div
                className={`grid gap-3 ${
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
                  const price = isYearlyPlan
                    ? plan.priceYearly || plan.priceMonthly
                    : plan.priceMonthly;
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
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`text-left p-4 rounded-2xl border-2 transition cursor-pointer ${
                        selected
                          ? "border-[#6730e3] bg-indigo-50/40"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-sm text-slate-900">{plan.name}</span>
                        <span className="font-extrabold text-sm text-[#6730e3]">
                          ₹{price}
                          <span className="text-[10px] font-semibold text-slate-500">
                            /{unitLabel}
                          </span>
                        </span>
                      </div>
                      <ul className="mt-2 space-y-1 text-[11px] text-slate-600">
                        {plan.features.slice(0, 3).map((f) => (
                          <li key={f} className="flex items-center gap-1.5">
                            <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>
            </section>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white font-extrabold text-sm shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Creating Workspace...
                </>
              ) : (
                <>
                  Launch {config.title} <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
