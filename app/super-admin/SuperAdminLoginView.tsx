"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
} from "lucide-react";

const GOOGLE_ERROR_MESSAGES: Record<string, string> = {
  super_admin_required:
    "Access denied: That Google account does not have Super Admin privileges.",
  google_cancelled: "Google Sign-In was cancelled.",
  google_state_mismatch: "Your sign-in session expired. Please try Google Sign-In again.",
  google_not_configured: "Google Sign-In is not configured on this server.",
  google_unverified_email: "Your Google email must be verified to sign in.",
  google_failed: "Google Sign-In failed. Please try again.",
};

type Mode = "login" | "forgot_send" | "forgot_reset";

export function SuperAdminLoginView({
  currentSignedIn,
  initialError,
}: {
  currentSignedIn: string | null;
  initialError?: string | null;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [authTab, setAuthTab] = useState<"email" | "phone">("email");

  // Login state
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Forgot password state
  const [resetIdentifier, setResetIdentifier] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showNewPass, setShowNewPass] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    initialError ? GOOGLE_ERROR_MESSAGES[initialError] || "Sign-in failed." : null
  );
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/super-admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password, rememberMe }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Authentication failed");
      }
      router.push(data.redirectTo || "/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: resetIdentifier.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to send OTP");
      setMode("forgot_reset");
      setSuccessMsg("Verification OTP sent. Enter it below with your new password.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: resetIdentifier.trim(),
          otp: otp.trim(),
          newPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to reset password");
      setIdentifier(resetIdentifier.trim());
      setPassword("");
      setOtp("");
      setNewPassword("");
      setMode("login");
      setSuccessMsg("Password updated successfully. Sign in below.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#100f23] text-white flex items-center justify-center p-5 relative overflow-hidden">
      {/* Ambient Royal Glow */}
      <div className="pointer-events-none absolute -top-32 -left-32 w-[420px] h-[420px] rounded-full bg-[#4f28c9]/25 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 w-[420px] h-[420px] rounded-full bg-[#c99b3b]/20 blur-[120px]" />

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#c99b3b]/35 bg-[#161332]/90 backdrop-blur-xl p-7 sm:p-9 shadow-2xl">
        {/* Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#c99b3b] to-[#f3d893] text-[#100f23] flex items-center justify-center shadow-lg shadow-[#c99b3b]/20 mb-4">
            {mode === "login" ? (
              <ShieldCheck className="w-7 h-7" />
            ) : (
              <KeyRound className="w-7 h-7" />
            )}
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#c99b3b]/15 border border-[#c99b3b]/35 text-[#f3d893] text-[10px] font-extrabold uppercase tracking-widest mb-2.5">
            Restricted URL · /super-admin
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            {mode === "login" ? "Super Admin Gateway" : "Reset Admin Password"}
          </h1>
          <p className="text-xs text-slate-300/80 mt-1.5">
            {mode === "login"
              ? "Dedicated platform control access for InvoiceDotCom administrators."
              : "Verify your registered Super Admin email or phone via OTP."}
          </p>
        </div>

        {currentSignedIn && mode === "login" && (
          <div className="mb-4 rounded-2xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              Currently signed in as <strong>{currentSignedIn}</strong> (non-admin). Sign in with a{" "}
              <code className="text-[#f3d893]">SUPER_ADMIN</code> account to continue.
            </span>
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-2xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-semibold text-rose-200">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="mb-4 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-semibold text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {mode === "login" ? (
          <div className="space-y-4">
            {/* Google Sign-In */}
            <a
              href="/api/auth/google?redirect=/admin"
              className="w-full h-11 rounded-xl bg-white hover:bg-slate-100 text-slate-900 text-sm font-bold flex items-center justify-center gap-2.5 shadow-md transition"
            >
              <svg className="w-4.5 h-4.5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              Continue with Google
            </a>

            <div className="relative flex items-center py-1">
              <div className="flex-1 border-t border-white/10" />
              <span className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Or Sign In With Credentials
              </span>
              <div className="flex-1 border-t border-white/10" />
            </div>

            {/* Email / Phone Switcher */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#100f23] border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setAuthTab("email");
                  setIdentifier("");
                }}
                className={`h-9 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  authTab === "email"
                    ? "bg-[#4f28c9] text-white shadow"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Mail className="w-3.5 h-3.5" /> Email
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab("phone");
                  setIdentifier("");
                }}
                className={`h-9 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  authTab === "phone"
                    ? "bg-[#4f28c9] text-white shadow"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Phone className="w-3.5 h-3.5" /> Phone
              </button>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  {authTab === "email" ? "Admin Email Address" : "Admin Phone Number"}
                </label>
                <div className="relative">
                  {authTab === "email" ? (
                    <Mail className="w-4 h-4 text-[#c99b3b] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  ) : (
                    <Phone className="w-4 h-4 text-[#c99b3b] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  )}
                  <input
                    type={authTab === "email" ? "email" : "tel"}
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={
                      authTab === "email" ? "admin@saveragraphics.com" : "+91 72248 46206"
                    }
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#100f23] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:border-[#c99b3b] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setSuccessMsg(null);
                      setResetIdentifier(identifier);
                      setMode("forgot_send");
                    }}
                    className="text-[11px] font-bold text-[#f3d893] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#c99b3b] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPass ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter Super Admin password"
                    className="w-full h-11 pl-10 pr-10 rounded-xl bg-[#100f23] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:border-[#c99b3b] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                    aria-label="Toggle password visibility"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-white/20 accent-[#c99b3b]"
                />
                Keep Super Admin session active for 7 days
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl bg-gradient-to-r from-[#c99b3b] to-[#f3d893] text-[#100f23] text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-[#c99b3b]/20 hover:opacity-95 disabled:opacity-50 transition cursor-pointer"
              >
                {loading ? "Verifying Access..." : "Enter Control Center"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        ) : mode === "forgot_send" ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                Registered Admin Email or Phone
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#c99b3b] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={resetIdentifier}
                  onChange={(e) => setResetIdentifier(e.target.value)}
                  placeholder="admin@saveragraphics.com"
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#100f23] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:border-[#c99b3b] focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl bg-gradient-to-r from-[#c99b3b] to-[#f3d893] text-[#100f23] text-sm font-extrabold flex items-center justify-center gap-2 disabled:opacity-50 transition cursor-pointer"
            >
              {loading ? "Sending OTP..." : "Send Verification OTP"}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMode("login");
              }}
              className="w-full h-10 rounded-xl border border-white/15 text-xs font-bold text-slate-300 hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Super Admin Login
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                6-Digit OTP
              </label>
              <input
                type="text"
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="Enter OTP"
                className="w-full h-11 px-3.5 rounded-xl bg-[#100f23] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:border-[#c99b3b] focus:outline-none tracking-widest"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#c99b3b] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showNewPass ? "text" : "password"}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full h-11 pl-10 pr-10 rounded-xl bg-[#100f23] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:border-[#c99b3b] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl bg-gradient-to-r from-[#c99b3b] to-[#f3d893] text-[#100f23] text-sm font-extrabold flex items-center justify-center gap-2 disabled:opacity-50 transition cursor-pointer"
            >
              {loading ? "Updating..." : "Update Password"}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMode("login");
              }}
              className="w-full h-10 rounded-xl border border-white/15 text-xs font-bold text-slate-300 hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
            </button>
          </form>
        )}

        <div className="mt-6 pt-4 border-t border-white/10 text-center text-[11px] text-slate-400">
          Encrypted JWT Session · Role-Verified <span className="text-[#f3d893] font-semibold">SUPER_ADMIN</span>
        </div>
      </div>
    </div>
  );
}
