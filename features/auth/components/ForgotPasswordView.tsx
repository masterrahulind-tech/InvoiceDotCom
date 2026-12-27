"use client";

import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Loader2,
  KeyRound,
} from "lucide-react";
import { AuthShell } from "./AuthShell";

type Step = "phone" | "reset";

function ForgotPasswordForm() {
  const router = useRouter();

  const [step, setStep] = useState<Step>("phone");
  const [identifier, setIdentifier] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to send OTP");
        return;
      }

      setStep("reset");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim(), otp, newPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to reset password");
        return;
      }

      router.push("/login");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: "#f3f0ff",
            border: "1px solid #e0d5ff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 14,
          }}
        >
          <KeyRound size={20} color="#6730e3" />
        </div>
        <h2 style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", letterSpacing: "-0.02em", margin: 0 }}>
          {step === "phone" ? "Reset your password" : "Enter verification code"}
        </h2>
        <p style={{ fontSize: 13.5, color: "#64748b", marginTop: 6, marginBottom: 0 }}>
          {step === "phone"
            ? "We'll send a 6-digit OTP to verify your identity."
            : `Enter the 6-digit code sent to ${identifier}.`}
        </p>
      </div>

      {step === "phone" ? (
        <form onSubmit={handleSendOtp} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
              Email or Phone Number
            </label>
            <div style={{ position: "relative" }}>
              <div style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#94a3b8", display: "flex" }}>
                <Mail size={16} />
              </div>
              <input
                type="text"
                placeholder="name@company.com or +91 98765 43210"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
                autoFocus
                style={{
                  width: "100%",
                  height: 44,
                  paddingLeft: 42,
                  paddingRight: 14,
                  borderRadius: 12,
                  border: "1.5px solid #e2e8f0",
                  background: "#f8fafc",
                  color: "#0f172a",
                  fontSize: 14,
                  outline: "none",
                }}
                className="focus:!bg-white focus:!border-[#6730e3]"
              />
            </div>
          </div>

          {error && (
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 8,
                padding: "11px 13px",
                borderRadius: 12,
                background: "#fff1f2",
                border: "1px solid #fecdd3",
                color: "#be123c",
                fontSize: 12.5,
              }}
            >
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || identifier.trim().length < 5}
            style={{
              width: "100%",
              height: 48,
              borderRadius: 12,
              border: "none",
              background: "linear-gradient(135deg, #6730e3 0%, #2563eb 100%)",
              color: "#ffffff",
              fontSize: 14.5,
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              cursor: loading ? "not-allowed" : "pointer",
              boxShadow: "0 10px 24px rgba(103, 48, 227, 0.28)",
              opacity: loading || identifier.trim().length < 5 ? 0.65 : 1,
            }}
          >
            {loading ? (
              <>
                <Loader2 size={17} className="animate-spin" /> Sending OTP...
              </>
            ) : (
              <>
                Send Reset OTP <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>
      ) : (
        <form onSubmit={handleResetPassword} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
              6-Digit OTP
            </label>
            <input
              type="text"
              inputMode="numeric"
              placeholder="000000"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              maxLength={6}
              required
              autoFocus
              style={{
                width: "100%",
                height: 48,
                padding: "0 16px",
                borderRadius: 12,
                border: "1.5px solid #e2e8f0",
                background: "#f8fafc",
                color: "#0f172a",
                fontSize: 20,
                fontWeight: 800,
                letterSpacing: "0.35em",
                textAlign: "center",
                outline: "none",
              }}
              className="focus:!bg-white focus:!border-[#6730e3]"
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
              New Password
            </label>
            <div style={{ position: "relative" }}>
              <div style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#94a3b8", display: "flex" }}>
                <Lock size={16} />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Minimum 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
                style={{
                  width: "100%",
                  height: 44,
                  paddingLeft: 42,
                  paddingRight: 44,
                  borderRadius: 12,
                  border: "1.5px solid #e2e8f0",
                  background: "#f8fafc",
                  color: "#0f172a",
                  fontSize: 14,
                  outline: "none",
                }}
                className="focus:!bg-white focus:!border-[#6730e3]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                style={{
                  position: "absolute",
                  right: 10,
                  top: "50%",
                  transform: "translateY(-50%)",
                  border: "none",
                  background: "transparent",
                  color: "#94a3b8",
                  cursor: "pointer",
                  padding: 4,
                  display: "flex",
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 8,
                padding: "11px 13px",
                borderRadius: 12,
                background: "#fff1f2",
                border: "1px solid #fecdd3",
                color: "#be123c",
                fontSize: 12.5,
              }}
            >
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || otp.length !== 6 || newPassword.length < 6}
            style={{
              width: "100%",
              height: 48,
              borderRadius: 12,
              border: "none",
              background: "linear-gradient(135deg, #6730e3 0%, #2563eb 100%)",
              color: "#ffffff",
              fontSize: 14.5,
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading || otp.length !== 6 || newPassword.length < 6 ? 0.65 : 1,
            }}
          >
            {loading ? (
              <>
                <Loader2 size={17} className="animate-spin" /> Resetting...
              </>
            ) : (
              "Reset Password"
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setStep("phone");
              setOtp("");
              setNewPassword("");
              setError(null);
            }}
            style={{
              border: "none",
              background: "transparent",
              color: "#64748b",
              fontSize: 12.5,
              fontWeight: 600,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              alignSelf: "flex-start",
              padding: 0,
            }}
          >
            <ArrowLeft size={14} /> Change email or phone
          </button>
        </form>
      )}

      <div
        style={{
          marginTop: 22,
          paddingTop: 18,
          borderTop: "1px solid #f1f5f9",
          fontSize: 13,
          color: "#64748b",
          textAlign: "center",
        }}
      >
        Remembered your password?{" "}
        <Link href="/login" style={{ color: "#6730e3", fontWeight: 700, textDecoration: "none" }}>
          Back to Sign in
        </Link>
      </div>
    </div>
  );
}

export function ForgotPasswordView() {
  return (
    <AuthShell
      headline="Recover access to your account safely."
      description="Verify your registered email or phone number with a one-time password and set a new secure password right away."
    >
      <Suspense fallback={<div style={{ textAlign: "center", padding: 32, color: "#64748b" }}>Loading...</div>}>
        <ForgotPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
