"use client";

import React from "react";
import Link from "next/link";
import {
  Receipt,
  ShieldCheck,
  FileText,
  BarChart3,
  Users,
  ArrowLeft,
  Lock,
  CheckCircle2,
} from "lucide-react";

export function GoogleLogo({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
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
  );
}

export function GoogleAuthButton({
  label = "Continue with Google",
  redirect = "/dashboard",
  onClickStart,
  loading = false,
}: {
  label?: string;
  redirect?: string;
  onClickStart?: () => void;
  loading?: boolean;
}) {
  const handleClick = () => {
    onClickStart?.();
    const url = `/api/auth/google?redirect=${encodeURIComponent(redirect)}`;
    window.location.href = url;
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      style={{
        width: "100%",
        height: 46,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
        borderRadius: 12,
        border: "1.5px solid #e2e8f0",
        background: "#ffffff",
        color: "#0f172a",
        fontSize: 14,
        fontWeight: 700,
        cursor: loading ? "not-allowed" : "pointer",
        boxShadow: "0 1px 3px rgba(15, 23, 42, 0.06)",
        transition: "all 0.2s ease",
        opacity: loading ? 0.7 : 1,
      }}
      className="hover:!border-slate-300 hover:!bg-slate-50 active:scale-[0.99]"
    >
      <GoogleLogo size={18} />
      <span>{loading ? "Redirecting to Google..." : label}</span>
    </button>
  );
}

export function AuthDivider({ label = "or continue with email or phone" }: { label?: string }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        margin: "20px 0",
      }}
    >
      <div style={{ flex: 1, height: 1, background: "#e2e8f0" }} />
      <span
        style={{
          fontSize: 11,
          fontWeight: 600,
          color: "#94a3b8",
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </span>
      <div style={{ flex: 1, height: 1, background: "#e2e8f0" }} />
    </div>
  );
}

export function AuthShell({
  headline,
  description,
  children,
}: {
  headline: string;
  description: string;
  children: React.ReactNode;
}) {
  const highlights = [
    { icon: FileText, title: "GST-Ready Invoicing", sub: "CGST, SGST, IGST & instant shareable PDFs" },
    { icon: Users, title: "Party & Udhaar Ledger", sub: "Track receivables with WhatsApp reminders" },
    { icon: BarChart3, title: "Live Business Insights", sub: "GSTR-1 reports, expenses & cashflow" },
  ];

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        background: "#f4f6fb",
        fontFamily: "var(--font-open-sans), 'Inter', system-ui, sans-serif",
      }}
    >
      {/* Left Brand Showcase Panel */}
      <div
        className="hidden lg:flex"
        style={{
          width: "48%",
          maxWidth: 640,
          position: "relative",
          overflow: "hidden",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "44px 52px",
          background: "linear-gradient(145deg, #0b0e17 0%, #141932 52%, #1e1b4b 100%)",
          color: "#ffffff",
        }}
      >
        {/* Subtle ambient glows */}
        <div
          style={{
            position: "absolute",
            top: -120,
            right: -120,
            width: 380,
            height: 380,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(103,48,227,0.42) 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: -140,
            left: -80,
            width: 360,
            height: 360,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(37,99,235,0.28) 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />

        {/* Brand Mark */}
        <div style={{ position: "relative", zIndex: 1, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Link
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 12,
              textDecoration: "none",
              color: "#fff",
            }}
          >
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                background: "linear-gradient(135deg, #6730e3 0%, #2563eb 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 8px 24px rgba(103,48,227,0.45)",
                border: "1px solid rgba(255,255,255,0.2)",
              }}
            >
              <Receipt size={20} color="#fff" />
            </div>
            <div>
              <div style={{ fontSize: 19, fontWeight: 800, letterSpacing: "-0.3px", lineHeight: 1.1 }}>
                Invoice<span style={{ fontWeight: 400, color: "#a5b4fc" }}>DotCom</span>
              </div>
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.14em",
                  color: "#6ee7b7",
                  marginTop: 2,
                }}
              >
                Business Suite
              </div>
            </div>
          </Link>

          <Link
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 14px",
              borderRadius: 10,
              fontSize: 12,
              fontWeight: 600,
              color: "#cbd5e1",
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.12)",
              textDecoration: "none",
            }}
          >
            <ArrowLeft size={14} /> Home
          </Link>
        </div>

        {/* Main Hero Copy + Features */}
        <div style={{ position: "relative", zIndex: 1, marginTop: 24, marginBottom: 24 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "6px 14px",
              borderRadius: 999,
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.14)",
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: "#c7d2fe",
              marginBottom: 20,
            }}
          >
            <ShieldCheck size={14} color="#6ee7b7" />
            Trusted GST Billing &amp; Accounting
          </div>

          <h1
            style={{
              fontSize: 38,
              fontWeight: 800,
              lineHeight: 1.15,
              letterSpacing: "-0.02em",
              color: "#ffffff",
              margin: 0,
            }}
          >
            {headline}
          </h1>
          <p
            style={{
              fontSize: 15,
              lineHeight: 1.65,
              color: "#cbd5e1",
              marginTop: 14,
              maxWidth: 440,
            }}
          >
            {description}
          </p>

          <div style={{ marginTop: 30, display: "flex", flexDirection: "column", gap: 14 }}>
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    padding: "12px 14px",
                    borderRadius: 14,
                    background: "rgba(255,255,255,0.05)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    backdropFilter: "blur(8px)",
                  }}
                >
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      background: "rgba(99,102,241,0.22)",
                      border: "1px solid rgba(129,140,248,0.28)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={18} color="#c7d2fe" />
                  </div>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: "#fff" }}>{item.title}</div>
                    <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 1 }}>{item.sub}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Floating Metric Bar */}
        <div
          style={{
            position: "relative",
            zIndex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "14px 18px",
            borderRadius: 16,
            background: "rgba(15,23,42,0.55)",
            border: "1px solid rgba(255,255,255,0.1)",
            backdropFilter: "blur(10px)",
            fontSize: 12,
            color: "#cbd5e1",
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Lock size={14} color="#6ee7b7" /> 256-bit TLS Encrypted
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <CheckCircle2 size={14} color="#93c5fd" /> GSTR-1 Ready
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <ShieldCheck size={14} color="#c4b5fd" /> Cloud Backup
          </span>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          padding: "28px 20px",
          position: "relative",
        }}
      >
        {/* Mobile Brand Header */}
        <div
          className="flex lg:hidden"
          style={{
            width: "100%",
            maxWidth: 440,
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 20,
          }}
        >
          <Link
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              textDecoration: "none",
              color: "#0f172a",
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: "linear-gradient(135deg, #6730e3 0%, #2563eb 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Receipt size={18} color="#fff" />
            </div>
            <span style={{ fontSize: 17, fontWeight: 800 }}>
              Invoice<span style={{ fontWeight: 400, color: "#6730e3" }}>DotCom</span>
            </span>
          </Link>
          <Link
            href="/"
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: "#475569",
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            <ArrowLeft size={14} /> Home
          </Link>
        </div>

        {/* Auth Card */}
        <div
          style={{
            width: "100%",
            maxWidth: 440,
            background: "#ffffff",
            borderRadius: 24,
            border: "1px solid #e2e8f0",
            boxShadow: "0 20px 50px rgba(15, 23, 42, 0.08)",
            padding: "36px 32px",
          }}
        >
          {children}
        </div>

        <p
          style={{
            marginTop: 20,
            fontSize: 11.5,
            color: "#94a3b8",
            textAlign: "center",
          }}
        >
          Protected by enterprise-grade session security · InvoiceDotCom
        </p>
      </div>
    </div>
  );
}
