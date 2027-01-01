import type { Metadata } from "next";
import { LegalPageShell } from "@/components/LegalPageShell";
import { SITE_CONTACT, SITE_FULL_NAME, SITE_PARENT_NAME, SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `How ${SITE_FULL_NAME} (${SITE_PARENT_NAME}) collects, uses, protects, and manages your personal and business billing data.`,
  alternates: { canonical: "/privacy-policy" },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/privacy-policy`,
    title: `Privacy Policy | ${SITE_FULL_NAME}`,
    description: `Privacy Policy and Google OAuth / DPDP Act 2023 data handling details for ${SITE_FULL_NAME}.`,
  },
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      title="Privacy Policy"
      badge="Legal & Privacy"
      subtitle={`Clear, transparent details on how ${SITE_FULL_NAME} collects, stores, secures, and uses your data.`}
      lastUpdated="January 2, 2027"
      activePath="/privacy-policy"
    >
      <section>
        <h2>1. Who We Are</h2>
        <p>
          <strong>{SITE_FULL_NAME}</strong> (accessible at{" "}
          <a href={SITE_CONTACT.website}>{SITE_CONTACT.websiteLabel}</a>) is a cloud GST billing,
          invoicing, inventory, and party ledger platform operated by{" "}
          <strong>{SITE_PARENT_NAME}</strong>. This Privacy Policy explains how we handle personal
          and business information in compliance with applicable Indian laws, including the
          Information Technology Act, 2000 and the Digital Personal Data Protection (DPDP) Act, 2023.
        </p>
      </section>

      <section>
        <h2>2. Information We Collect</h2>
        <ul>
          <li>
            <strong>Account Information:</strong> Name, email address, phone number, and encrypted
            password hash when you sign up using email/phone.
          </li>
          <li>
            <strong>Google Sign-In Data:</strong> If you choose &ldquo;Continue with Google,&rdquo;
            we receive only your verified email address and display name via Google OAuth 2.0
            (<code>openid email profile</code> scopes). We do not access your Gmail, Drive,
            Contacts, or other Google data.
          </li>
          <li>
            <strong>Business &amp; Billing Data:</strong> Business name, GSTIN, PAN, address,
            invoice records, line items, client/party ledger entries, inventory items, expenses,
            and payment records that you voluntarily enter into your workspace.
          </li>
          <li>
            <strong>Technical, Device &amp; Location Telemetry:</strong> Essential session cookies,
            IP address, browser/OS/device metadata, approximate region (and optional browser
            location only if explicitly permitted), and server security logs needed to protect
            accounts, prevent abuse, and support onboarding inquiries.
          </li>
        </ul>
      </section>

      <section>
        <h2>3. How We Use Your Information</h2>
        <ul>
          <li>To authenticate your account and isolate your business workspace from other tenants.</li>
          <li>To generate GST invoices, party ledgers, inventory updates, and GSTR-1 reports.</li>
          <li>To deliver account recovery codes (OTPs), support responses, and service notices.</li>
          <li>To prevent abuse, unauthorized access, fraud, and security incidents.</li>
          <li>We <strong>never sell, rent, or trade</strong> your personal or business billing data to third parties.</li>
        </ul>
      </section>

      <section>
        <h2>4. Cookies &amp; Session Storage</h2>
        <p>
          We use strictly necessary HTTP-only, SameSite-protected cookies (<code>invoicedotcom_session</code>)
          to keep you securely signed in, plus short-lived OAuth state cookies during Google Sign-In
          to prevent CSRF attacks. We do not use invasive cross-site advertising cookies.
        </p>
      </section>

      <section>
        <h2>5. Data Storage, Security &amp; Retention</h2>
        <p>
          Your data is stored on encrypted PostgreSQL infrastructure over TLS/HTTPS. Passwords are
          hashed using bcrypt, and API endpoints enforce authenticated, tenant-scoped access
          controls. We retain your workspace data for as long as your account remains active or as
          required by applicable tax and accounting regulations.
        </p>
      </section>

      <section>
        <h2>6. Your Rights &amp; Data Deletion</h2>
        <p>
          You may request access, correction, export, or permanent deletion of your account and
          associated workspace data at any time by contacting us at{" "}
          <a href={`mailto:${SITE_CONTACT.email}`}>{SITE_CONTACT.email}</a> or calling{" "}
          <a href={SITE_CONTACT.phoneHref}>{SITE_CONTACT.phone}</a>. We respond to verified
          privacy requests within 7 business days.
        </p>
      </section>

      <section>
        <h2>7. Grievance Officer &amp; Contact</h2>
        <p>
          If you have any questions, concerns, or grievances regarding this Privacy Policy or how
          your data is handled, please contact:
        </p>
        <ul>
          <li><strong>Company:</strong> {SITE_FULL_NAME} ({SITE_PARENT_NAME})</li>
          <li><strong>Email:</strong> <a href={`mailto:${SITE_CONTACT.email}`}>{SITE_CONTACT.email}</a></li>
          <li><strong>Phone / WhatsApp:</strong> <a href={SITE_CONTACT.phoneHref}>{SITE_CONTACT.phone}</a></li>
          <li><strong>Website:</strong> <a href={SITE_CONTACT.website}>{SITE_CONTACT.websiteLabel}</a></li>
        </ul>
      </section>
    </LegalPageShell>
  );
}
