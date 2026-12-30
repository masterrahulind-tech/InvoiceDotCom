import { ImageResponse } from "next/og";

export const alt =
  "InvoiceDotCom (IDC) — GST Billing, Invoice, Inventory & Accounting Suite";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "linear-gradient(135deg, #0b0e17 0%, #171b36 48%, #2e1065 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: 18,
                background: "linear-gradient(135deg, #6730e3 0%, #2563eb 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 28,
                fontWeight: 900,
                color: "#ffffff",
                boxShadow: "0 12px 32px rgba(103,48,227,0.45)",
              }}
            >
              IDC
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: -0.5 }}>
                InvoiceDotCom
              </div>
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 600,
                  color: "#a5b4fc",
                  letterSpacing: 2,
                  textTransform: "uppercase",
                }}
              >
                IDC · GST Business Suite
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              padding: "10px 20px",
              borderRadius: 999,
              border: "1px solid rgba(255,255,255,0.22)",
              background: "rgba(255,255,255,0.08)",
              fontSize: 18,
              fontWeight: 700,
              color: "#e0e7ff",
            }}
          >
            idc.saveragraphics.com
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", maxWidth: 940 }}>
          <div
            style={{
              fontSize: 58,
              fontWeight: 900,
              lineHeight: 1.12,
              letterSpacing: -1.5,
              marginBottom: 22,
            }}
          >
            Smart GST Billing, Invoicing, Inventory &amp; Party Ledgers
          </div>
          <div
            style={{
              fontSize: 24,
              color: "#cbd5e1",
              lineHeight: 1.45,
            }}
          >
            Generate GST invoices with UPI QR codes, sync real-time inventory,
            automate WhatsApp reminders, and export GSTR-1 reports in seconds.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            fontSize: 18,
            fontWeight: 700,
            color: "#e2e8f0",
          }}
        >
          <span
            style={{
              padding: "10px 20px",
              borderRadius: 12,
              background: "rgba(103,48,227,0.35)",
              border: "1px solid rgba(167,139,250,0.4)",
            }}
          >
            GST &amp; E-Invoice Ready
          </span>
          <span
            style={{
              padding: "10px 20px",
              borderRadius: 12,
              background: "rgba(37,99,235,0.3)",
              border: "1px solid rgba(96,165,250,0.4)",
            }}
          >
            Digital Party Ledger
          </span>
          <span
            style={{
              padding: "10px 20px",
              borderRadius: 12,
              background: "rgba(16,185,129,0.22)",
              border: "1px solid rgba(52,211,153,0.4)",
            }}
          >
            A4 / Thermal POS Print
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
