"use client";

import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  User,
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

function getPasswordStrength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[A-Z]/.test(pw) && /[0-9]/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  const labels = ["", "Weak", "Fair", "Good", "Strong"];
  const colors = ["#e2e8f0", "#ef4444", "#f59e0b", "#3b82f6", "#10b981"];
  return { score, label: labels[score] || "", color: colors[score] || "#e2e8f0" };
}

function SignupForm() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [method, setMethod] = useState<"email" | "phone">("email");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(true);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strength = getPasswordStrength(password);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: identifier.trim(),
          name: name.trim(),
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to create account");
        if (res.status === 409 || data.alreadyRegistered) {
          const target = `/login?identifier=${encodeURIComponent(identifier.trim())}&notice=already_registered`;
          window.setTimeout(() => {
            router.replace(target);
          }, 900);
        }
        return;
      }

      router.push("/onboarding");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 22 }}>
        <h2
          style={{
            fontSize: 26,
            fontWeight: 800,
            color: "#0f172a",
            letterSpacing: "-0.02em",
            margin: 0,
          }}
        >
          Create your account
        </h2>
        <p style={{ fontSize: 13.5, color: "#64748b", marginTop: 6, marginBottom: 0 }}>
          Start billing and tracking your business in under 2 minutes.
        </p>
      </div>

      {/* Google Signup Button */}
      <GoogleAuthButton
        label="Sign up with Google"
        redirect="/onboarding"
        mode="signup"
        loading={googleLoading}
        onClickStart={() => setGoogleLoading(true)}
      />

      <AuthDivider label="or register with email or phone" />

      <form onSubmit={handleSignup} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {/* Full Name */}
        <div>
          <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
            Full Name
          </label>
          <div style={{ position: "relative" }}>
            <div style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#94a3b8", display: "flex" }}>
              <User size={16} />
            </div>
            <input
              type="text"
              placeholder="e.g. Rajesh Kumar"
              value={name}
              onChange={(e) => setName(e.target.value)}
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

        {/* Email / Phone Switch */}
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", margin: 0 }}>
              {method === "email" ? "Work Email" : "Phone Number"}
            </label>
            <button
              type="button"
              onClick={() => {
                setMethod((m) => (m === "email" ? "phone" : "email"));
                setIdentifier("");
              }}
              style={{
                border: "none",
                background: "transparent",
                color: "#6730e3",
                fontSize: 11.5,
                fontWeight: 700,
                cursor: "pointer",
                padding: 0,
              }}
            >
              Use {method === "email" ? "phone" : "email"} instead
            </button>
          </div>
          <div style={{ position: "relative" }}>
            <div style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#94a3b8", display: "flex" }}>
              {method === "email" ? <Mail size={16} /> : <Phone size={16} />}
            </div>
            <input
              type={method === "email" ? "email" : "tel"}
              placeholder={method === "email" ? "name@company.com" : "+91 98765 43210"}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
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

        {/* Password + Strength Meter */}
        <div>
          <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
            Password
          </label>
          <div style={{ position: "relative" }}>
            <div style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#94a3b8", display: "flex" }}>
              <Lock size={16} />
            </div>
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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
          {password.length > 0 && (
            <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 4 }}>
                {[1, 2, 3, 4].map((level) => (
                  <div
                    key={level}
                    style={{
                      height: 4,
                      borderRadius: 99,
                      background: level <= strength.score ? strength.color : "#e2e8f0",
                      transition: "background 0.2s",
                    }}
                  />
                ))}
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, color: strength.color, minWidth: 42, textAlign: "right" }}>
                {strength.label}
              </span>
            </div>
          )}
        </div>

        {/* Terms */}
        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontSize: 12,
            color: "#475569",
            cursor: "pointer",
            marginTop: 2,
          }}
        >
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            required
            style={{ accentColor: "#6730e3", width: 15, height: 15 }}
          />
          <span>
            I agree to the{" "}
            <Link href="/terms" style={{ color: "#6730e3", fontWeight: 700, textDecoration: "none" }}>
              Terms
            </Link>{" "}
            &amp;{" "}
            <Link href="/privacy-policy" style={{ color: "#6730e3", fontWeight: 700, textDecoration: "none" }}>
              Privacy Policy
            </Link>
          </span>
        </label>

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
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !agreed || identifier.trim().length < 5 || !name.trim() || password.length < 6}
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
            opacity: loading || !agreed || identifier.trim().length < 5 || !name.trim() || password.length < 6 ? 0.65 : 1,
            marginTop: 4,
          }}
        >
          {loading ? (
            <>
              <Loader2 size={17} className="animate-spin" /> Creating account...
            </>
          ) : (
            <>
              Create Free Account <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>

      <div
        style={{
          marginTop: 20,
          paddingTop: 18,
          borderTop: "1px solid #f1f5f9",
          fontSize: 13,
          color: "#64748b",
          textAlign: "center",
        }}
      >
        Already have an account?{" "}
        <Link href="/login" style={{ color: "#6730e3", fontWeight: 700, textDecoration: "none" }}>
          Sign in
        </Link>
      </div>

      <div
        style={{
          marginTop: 12,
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
        No credit card required · Free onboarding
      </div>
    </div>
  );
}

export function SignupView() {
  return (
    <AuthShell
      headline="Launch your modern GST billing workspace."
      description="Join businesses simplifying invoicing, party udhaar ledgers, stock management, and tax filings in one streamlined dashboard."
    >
      <Suspense fallback={<div style={{ textAlign: "center", padding: 32, color: "#64748b" }}>Loading...</div>}>
        <SignupForm />
      </Suspense>
    </AuthShell>
  );
}
