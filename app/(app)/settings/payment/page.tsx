"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  CheckCircle2,
  CreditCard,
  Edit3,
  Landmark,
  Link2,
  Plus,
  QrCode,
  Save,
  Smartphone,
  Star,
  Wallet,
  X,
} from "lucide-react";
import {
  HAPTIC_DETENT_CLASS,
  HoldToConfirmButton,
  ProgressButton,
  SkeletonHandoff,
  TiltCard,
} from "@/components/ui/MotionPrimitives";

interface PaymentMethodRow {
  id: string;
  type: "UPI" | "BANK_ACCOUNT" | "CARD_TERMINAL" | "PAYMENT_LINK" | "CASH_COUNTER";
  value: string;
  isDefault: boolean;
}

const METHOD_META: Record<
  PaymentMethodRow["type"],
  { label: string; placeholder: string; icon: React.ComponentType<{ className?: string }> }
> = {
  UPI: {
    label: "UPI ID / VPA",
    placeholder: "e.g. business@okaxis or 9876543210@paytm",
    icon: Smartphone,
  },
  BANK_ACCOUNT: {
    label: "Bank Account (A/C & IFSC)",
    placeholder: "e.g. HDFC Bank · A/C 502000123456 · IFSC HDFC0001234",
    icon: Landmark,
  },
  CARD_TERMINAL: {
    label: "Card / EDC Machine",
    placeholder: "e.g. Pine Labs Counter 1 / Razorpay POS",
    icon: CreditCard,
  },
  PAYMENT_LINK: {
    label: "Online Payment Link",
    placeholder: "e.g. https://rzp.io/l/yourstore",
    icon: Link2,
  },
  CASH_COUNTER: {
    label: "Cash Drawer / Counter",
    placeholder: "e.g. Main Billing Counter Cash",
    icon: Wallet,
  },
};

export default function PaymentSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [businessName, setBusinessName] = useState("My Business");
  const [upiId, setUpiId] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [methods, setMethods] = useState<PaymentMethodRow[]>([]);

  const [savingUpi, setSavingUpi] = useState(false);
  const [addingMethod, setAddingMethod] = useState(false);
  const [newType, setNewType] = useState<PaymentMethodRow["type"]>("BANK_ACCOUNT");
  const [newValue, setNewValue] = useState("");
  const [newDefault, setNewDefault] = useState(false);
  const [editingMethodId, setEditingMethodId] = useState<string | null>(null);
  const [editingMethodValue, setEditingMethodValue] = useState("");
  const [savingMethodEdit, setSavingMethodEdit] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  };

  const loadSettings = async () => {
    try {
      const res = await fetch("/api/settings/payment", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setBusinessName(data.businessName || "My Business");
      setUpiId(data.upiId || "");
      setMethods(data.paymentMethods || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSettings();
  }, []);

  useEffect(() => {
    if (!upiId.trim()) return;
    let cancelled = false;
    const upiUri = `upi://pay?pa=${encodeURIComponent(upiId.trim())}&pn=${encodeURIComponent(
      businessName
    )}&cu=INR`;
    QRCode.toDataURL(upiUri, { width: 180, margin: 1 })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl("");
      });
    return () => {
      cancelled = true;
    };
  }, [upiId, businessName]);

  const handleSaveUpi = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingUpi(true);
    try {
      const res = await fetch("/api/settings/payment", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_upi", upiId }),
      });
      if (!res.ok) throw new Error("Failed to save UPI ID");
      notify("Business UPI ID & Invoice QR updated!");
    } catch {
      notify("Could not save UPI ID");
    } finally {
      setSavingUpi(false);
    }
  };

  const handleAddMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newValue.trim()) return;
    setAddingMethod(true);
    try {
      const res = await fetch("/api/settings/payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: newType,
          value: newValue.trim(),
          isDefault: newDefault,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to add method");
      setNewValue("");
      setNewDefault(false);
      await loadSettings();
      notify("Payment method added!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not add payment method");
    } finally {
      setAddingMethod(false);
    }
  };

  const handleSetDefault = async (id: string) => {
    const res = await fetch("/api/settings/payment", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set_default", id, isDefault: true }),
    });
    if (res.ok) {
      await loadSettings();
      notify("Default payment method updated!");
    }
  };

  const handleDeleteMethod = async (id: string) => {
    const res = await fetch(`/api/settings/payment?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadSettings();
      notify("Payment method removed");
    }
  };

  const handleSaveMethodEdit = async (id: string) => {
    if (!editingMethodValue.trim()) return;
    setSavingMethodEdit(true);
    try {
      const res = await fetch("/api/settings/payment", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_method",
          id,
          value: editingMethodValue.trim(),
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to update payment method");
      }
      setEditingMethodId(null);
      setEditingMethodValue("");
      await loadSettings();
      notify("Payment method updated!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not update method");
    } finally {
      setSavingMethodEdit(false);
    }
  };

  return (
    <SkeletonHandoff
      loading={loading}
      skeleton={
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="h-72 rounded-2xl bg-slate-200/70" />
          <div className="lg:col-span-2 h-72 rounded-2xl bg-slate-200/70" />
        </div>
      }
    >
      <div className="space-y-6">
        {toast && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{toast}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left: Primary UPI & Live Invoice QR Preview */}
          <TiltCard className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-indigo-50 text-[#6730e3] flex items-center justify-center">
                <QrCode className="w-4.5 h-4.5" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">Invoice &amp; POS UPI QR</h2>
                <p className="text-[11px] text-slate-500">Printed automatically on bills</p>
              </div>
            </div>

            <form onSubmit={handleSaveUpi} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Primary Business UPI ID
                </label>
                <input
                  type="text"
                  placeholder="e.g. yourstore@okicici"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900 focus:border-[#6730e3] focus:outline-none"
                />
              </div>
              <ProgressButton
                type="submit"
                loading={savingUpi}
                idleLabel="Save UPI ID"
                loadingLabel="Saving..."
                className="w-full h-10 rounded-xl bg-[#6730e3] hover:bg-[#5a25d1] text-white text-xs font-bold shadow-xs"
              />
            </form>

            <div className="pt-4 border-t border-slate-100 flex flex-col items-center text-center">
              {upiId.trim() && qrDataUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrDataUrl}
                    alt="UPI Payment QR"
                    className="w-36 h-36 rounded-xl border border-slate-200 p-1.5 bg-white shadow-2xs"
                  />
                  <span className="mt-2 text-[11px] font-mono font-bold text-slate-600">
                    {upiId}
                  </span>
                </>
              ) : (
                <div className="w-36 h-36 rounded-xl border border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center text-slate-400 text-[11px] p-3">
                  <QrCode className="w-7 h-7 mb-1.5 opacity-40" />
                  Enter UPI ID to preview live QR
                </div>
              )}
            </div>
          </TiltCard>

          {/* Right: Add Method + Saved Methods */}
          <div className="lg:col-span-2 space-y-6">
            {/* Add Payment Method */}
            <form
              onSubmit={handleAddMethod}
              className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Add Payment / Settlement Method
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Configure bank accounts, additional UPIs, card EDC terminals, or payment links.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Method Type
                  </label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as PaymentMethodRow["type"])}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900 focus:border-[#6730e3] focus:outline-none"
                  >
                    {Object.entries(METHOD_META).map(([key, meta]) => (
                      <option key={key} value={key}>
                        {meta.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Account / ID / Terminal Details
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={METHOD_META[newType].placeholder}
                    value={newValue}
                    onChange={(e) => setNewValue(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 focus:border-[#6730e3] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newDefault}
                    onChange={(e) => setNewDefault(e.target.checked)}
                    className="rounded border-slate-300 accent-[#6730e3]"
                  />
                  Set as primary default method
                </label>
                <ProgressButton
                  type="submit"
                  loading={addingMethod}
                  idleLabel="Add Payment Method"
                  loadingLabel="Adding..."
                  icon={<Plus className="w-3.5 h-3.5" />}
                  className="h-9 px-4 rounded-xl bg-slate-900 hover:bg-[#6730e3] text-white text-xs font-bold"
                />
              </div>
            </form>

            {/* Saved Payment Methods List */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Configured Payment Methods ({methods.length})
                </h3>
              </div>

              {methods.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-400">
                  No bank accounts or terminals added yet. Use the form above to add one.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {methods.map((m) => {
                    const meta = METHOD_META[m.type] || METHOD_META.BANK_ACCOUNT;
                    const Icon = meta.icon;
                    return (
                      <div
                        key={m.id}
                        className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                          m.isDefault
                            ? "border-[#6730e3]/40 bg-indigo-50/30"
                            : "border-slate-200 bg-white"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                {meta.label}
                              </span>
                              {m.isDefault && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                  <Star className="w-2.5 h-2.5 fill-current" /> Default
                                </span>
                              )}
                            </div>
                            {editingMethodId === m.id ? (
                              <div className="flex items-center gap-2 mt-1.5">
                                <input
                                  type="text"
                                  value={editingMethodValue}
                                  onChange={(e) => setEditingMethodValue(e.target.value)}
                                  className="h-8 px-2.5 rounded-lg border border-indigo-300 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-[#6730e3] min-w-[200px]"
                                />
                                <button
                                  type="button"
                                  disabled={savingMethodEdit}
                                  onClick={() => void handleSaveMethodEdit(m.id)}
                                  className="h-8 px-2.5 rounded-lg bg-[#6730e3] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                                >
                                  <Save className="w-3 h-3" /> Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingMethodId(null);
                                    setEditingMethodValue("");
                                  }}
                                  className="h-8 px-2 rounded-lg border border-slate-200 bg-white text-slate-600 text-[11px] font-bold inline-flex items-center cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <div className="text-xs sm:text-sm font-bold text-slate-900 truncate mt-0.5">
                                {m.value}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {editingMethodId !== m.id && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingMethodId(m.id);
                                setEditingMethodValue(m.value);
                              }}
                              className={`h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:border-[#6730e3] hover:text-[#6730e3] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${HAPTIC_DETENT_CLASS}`}
                            >
                              <Edit3 className="w-3 h-3" /> Edit
                            </button>
                          )}
                          {!m.isDefault && (
                            <button
                              type="button"
                              onClick={() => handleSetDefault(m.id)}
                              className={`h-8 px-3 rounded-lg border border-slate-200 bg-white hover:border-[#6730e3] hover:text-[#6730e3] text-[11px] font-bold cursor-pointer ${HAPTIC_DETENT_CLASS}`}
                            >
                              Set Default
                            </button>
                          )}
                          <HoldToConfirmButton
                            label="Hold to Remove"
                            holdingLabel="Removing..."
                            onConfirm={() => handleDeleteMethod(m.id)}
                            className="h-8 px-3 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-[11px] font-bold transition-colors"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </SkeletonHandoff>
  );
}
