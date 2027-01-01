"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { AuthShell, GoogleAuthButton, AuthDivider } from "./AuthShell";

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  google_not_configured:
    "Google Sign-In needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET added to your .env file. Use email or phone login below for now.",
  google_cancelled: "Google Sign-In was cancelled. Please try again.",
  google_state_mismatch: "Your sign-in session expired. Please try Google Sign-In again.",
  google_unverified_email: "Your Google account email is not verified.",
  google_failed: "Could not complete Google Sign-In. Please try again.",
};

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawRedirect = searchParams.get("redirect") || "/dashboard";
  const redirect =
    rawRedirect.startsWith("/") && !rawRedirect.startsWith("//") && !rawRedirect.startsWith("/\\")
      ? rawRedirect
      : "/dashboard";
  const oauthError = searchParams.get("error");
  const presetIdentifier = searchParams.get("identifier") || "";
  const notice = searchParams.get("notice");

  const [method, setMethod] = useState<"email" | "phone">(
    presetIdentifier && !presetIdentifier.includes("@") ? "phone" : "email"
  );
  const [identifier, setIdentifier] = useState(presetIdentifier);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    oauthError ? OAUTH_ERROR_MESSAGES[oauthError] || "Sign-in failed. Please try again." : null
  );
  const infoNotice =
    notice === "already_registered"
      ? "This account is already registered. Please sign in to continue."
      : null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim(), password, rememberMe }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Invalid email/phone or password.");
        return;
      }

      router.push(data.needsOnboarding ? "/onboarding" : redirect);
      router.refresh();
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2
          style={{
            fontSize: 26,
            fontWeight: 800,
            color: "#0f172a",
            letterSpacing: "-0.02em",
            margin: 0,
          }}
        >
          Welcome back
        </h2>
        <p style={{ fontSize: 13.5, color: "#64748b", marginTop: 6, marginBottom: 0 }}>
          Sign in to manage invoices, parties, and GST reports.
        </p>
      </div>

      {infoNotice && (
        <div
          style={{
            marginBottom: 16,
            padding: "10px 14px",
            borderRadius: 12,
            background: "#eef2ff",
            border: "1px solid #c7d2fe",
            color: "#3730a3",
            fontSize: 12.5,
            fontWeight: 700,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <AlertCircle size={16} />
          <span>{infoNotice}</span>
        </div>
      )}

      {/* Google Login Button */}
      <GoogleAuthButton
        label="Continue with Google"
        redirect={redirect}
        loading={googleLoading}
        onClickStart={() => setGoogleLoading(true)}
      />

      <AuthDivider label="or sign in with credentials" />

      {/* Email / Phone Segmented Tabs */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 4,
          padding: 4,
          borderRadius: 12,
          background: "#f1f5f9",
          border: "1px solid #e2e8f0",
          marginBottom: 18,
        }}
      >
        {(
          [
            { id: "email", label: "Email", Icon: Mail },
            { id: "phone", label: "Phone", Icon: Phone },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = method === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMethod(id);
                setIdentifier("");
                setError(null);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                height: 36,
                borderRadius: 9,
                border: "none",
                fontSize: 12.5,
                fontWeight: 700,
                cursor: "pointer",
                background: active ? "#ffffff" : "transparent",
                color: active ? "#0f172a" : "#64748b",
                boxShadow: active ? "0 1px 4px rgba(15,23,42,0.08)" : "none",
                transition: "all 0.15s ease",
              }}
            >
              <Icon size={14} color={active ? "#6730e3" : "#94a3b8"} />
              {label}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Identifier */}
        <div>
          <label
            style={{
              display: "block",
              fontSize: 12,
              fontWeight: 700,
              color: "#334155",
              marginBottom: 6,
            }}
          >
            {method === "email" ? "Email Address" : "Phone Number"}
          </label>
          <div style={{ position: "relative" }}>
            <div
              style={{
                position: "absolute",
                left: 14,
                top: "50%",
                transform: "translateY(-50%)",
                color: "#94a3b8",
                display: "flex",
              }}
            >
              {method === "email" ? <Mail size={16} /> : <Phone size={16} />}
            </div>
            <input
              type={method === "email" ? "email" : "tel"}
              placeholder={method === "email" ? "name@company.com" : "+91 98765 43210"}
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
                transition: "all 0.15s",
              }}
              className="focus:!bg-white focus:!border-[#6730e3]"
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 6,
            }}
          >
            <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", margin: 0 }}>
              Password
            </label>
            <Link
              href="/forgot-password"
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: "#6730e3",
                textDecoration: "none",
              }}
            >
              Forgot password?
            </Link>
          </div>
          <div style={{ position: "relative" }}>
            <div
              style={{
                position: "absolute",
                left: 14,
                top: "50%",
                transform: "translateY(-50%)",
                color: "#94a3b8",
                display: "flex",
              }}
            >
              <Lock size={16} />
            </div>
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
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
                transition: "all 0.15s",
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

        {/* Remember Me */}
        <label
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            fontSize: 12.5,
            color: "#475569",
            fontWeight: 500,
            cursor: "pointer",
            marginBottom: 0,
          }}
        >
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            style={{ accentColor: "#6730e3", width: 15, height: 15, cursor: "pointer" }}
          />
          Keep me signed in for 7 days
        </label>

        {/* Error Alert */}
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
              fontWeight: 500,
              lineHeight: 1.45,
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{error}</span>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || identifier.trim().length < 5 || !password}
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
            opacity: loading || identifier.trim().length < 5 || !password ? 0.65 : 1,
            transition: "all 0.2s ease",
            marginTop: 4,
          }}
        >
          {loading ? (
            <>
              <Loader2 size={17} className="animate-spin" /> Signing in...
            </>
          ) : (
            <>
              Sign in to Dashboard <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>

      {/* Footer Switch Link */}
      <div
        style={{
          marginTop: 22,
          paddingTop: 18,
          borderTop: "1px solid #f1f5f9",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontSize: 13,
          color: "#64748b",
        }}
      >
        <span>
          New to InvoiceDotCom?{" "}
          <Link href="/signup" style={{ color: "#6730e3", fontWeight: 700, textDecoration: "none" }}>
            Create free account
          </Link>
        </span>
      </div>

      {/* Security badge */}
      <div
        style={{
          marginTop: 14,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          fontSize: 11,
          color: "#94a3b8",
          fontWeight: 600,
        }}
      >
        <ShieldCheck size={13} color="#10b981" />
        Encrypted JWT session · Safe &amp; instant login
      </div>
    </div>
  );
}

export function LoginView() {
  return (
    <AuthShell
      headline="Run your entire business billing in one place."
      description="Create GST-compliant invoices, track party ledgers, manage inventory, and view real-time revenue insights without switching tools."
    >
      <Suspense fallback={<div style={{ textAlign: "center", padding: 32, color: "#64748b" }}>Loading...</div>}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
