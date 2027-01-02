"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  QrCode,
  ShieldCheck,
  X,
} from "lucide-react";
import { HAPTIC_DETENT_CLASS, triggerHaptic } from "@/components/ui/MotionPrimitives";

export function UpiQrPayModal({
  open,
  onClose,
  amount,
  upiId,
  businessName,
  referenceLabel,
  paymentLink,
  confirmLabel = "Payment Received · Generate Bill",
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  amount: number;
  upiId: string;
  businessName: string;
  referenceLabel: string;
  paymentLink?: string | null;
  confirmLabel?: string;
  onConfirm: (utrRef: string) => void | Promise<void>;
}) {
  const [qrUrl, setQrUrl] = useState("");
  const [utr, setUtr] = useState("");
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (!open || !upiId.trim() || amount <= 0) return;
    let cancelled = false;
    const uri = `upi://pay?pa=${encodeURIComponent(upiId.trim())}&pn=${encodeURIComponent(
      businessName || "InvoiceDotCom"
    )}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(referenceLabel)}`;

    QRCode.toDataURL(uri, { width: 220, margin: 1 })
      .then((url) => {
        if (!cancelled) setQrUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrUrl("");
      });
    return () => {
      cancelled = true;
    };
  }, [open, upiId, businessName, amount, referenceLabel]);

  if (!open) return null;

  const handleVerifyAndGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    triggerHaptic("medium");
    setVerifying(true);
    try {
      await new Promise((r) => setTimeout(r, 550));
      await onConfirm(utr.trim());
      setUtr("");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-[#100f23]/60 backdrop-blur-xs animate-in fade-in duration-150"
        onClick={onClose}
      />
      <form
        onSubmit={handleVerifyAndGenerate}
        className="relative z-10 w-full max-w-sm rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden animate-in zoom-in-95 fade-in duration-200"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#1e0b4b] via-[#311b92] to-[#1d4ed8] px-5 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center">
              <QrCode className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-extrabold">Scan &amp; Pay via UPI</h3>
              <p className="text-[11px] text-indigo-100/80 truncate max-w-[200px]">
                {referenceLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Amount Display */}
          <div className="text-center">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Exact Payable Amount
            </div>
            <div className="text-3xl font-black text-slate-900 tabular-nums mt-0.5">
              ₹{amount.toFixed(2)}
            </div>
          </div>

          {/* QR Code Box */}
          {upiId.trim() && qrUrl ? (
            <div className="flex flex-col items-center">
              <div className="p-3 rounded-2xl border-2 border-indigo-100 bg-white shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrUrl} alt="Dynamic UPI QR" loading="lazy" decoding="async" className="w-44 h-44" />
              </div>
              <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-[11px] font-mono font-bold text-slate-700">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                {upiId}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-amber-300 bg-amber-50 p-4 text-center space-y-2">
              <p className="text-xs font-semibold text-amber-900">
                No Business UPI ID configured yet.
              </p>
              <Link
                href="/settings/payment"
                onClick={onClose}
                className="inline-flex items-center gap-1 text-xs font-extrabold text-[#4f28c9] hover:underline"
              >
                Configure UPI ID in Payment Settings <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          )}

          {paymentLink && (
            <a
              href={paymentLink}
              target="_blank"
              rel="noreferrer"
              className="w-full h-9 rounded-xl border border-indigo-200 bg-indigo-50/70 text-[#4f28c9] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-indigo-100/70 transition"
            >
              Open Online Payment Link <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              UPI Ref / UTR Number (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. 412345678901"
              value={utr}
              onChange={(e) => setUtr(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-mono font-semibold focus:border-[#4f28c9] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={verifying}
            className={`w-full h-11 rounded-xl bg-gradient-to-r from-[#1e0b4b] via-[#311b92] to-[#1d4ed8] text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg cursor-pointer disabled:opacity-60 ${HAPTIC_DETENT_CLASS}`}
          >
            {verifying ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Verifying &amp; Generating Bill...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-300" /> {confirmLabel}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
