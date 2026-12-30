import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/LegalPageShell";
import { SITE_CONTACT, SITE_FULL_NAME, SITE_PARENT_NAME, SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: `Terms and conditions governing use of ${SITE_FULL_NAME} (${SITE_PARENT_NAME}) GST billing and accounting software.`,
  alternates: { canonical: "/terms" },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/terms`,
    title: `Terms of Service | ${SITE_FULL_NAME}`,
    description: `Terms of Service for using ${SITE_FULL_NAME} at ${SITE_CONTACT.websiteLabel}.`,
  },
};

export default function TermsOfServicePage() {
  return (
    <LegalPageShell
      title="Terms of Service"
      badge="Terms & Conditions"
      subtitle={`Please review the rules and responsibilities governing access to ${SITE_FULL_NAME}.`}
      lastUpdated="December 31, 2026"
      activePath="/terms"
    >
      <section>
        <h2>1. Acceptance of Terms</h2>
        <p>
          By accessing or creating an account on{" "}
          <a href={SITE_CONTACT.website}>{SITE_CONTACT.websiteLabel}</a> (operated by{" "}
          <strong>{SITE_PARENT_NAME}</strong>), you agree to be bound by these Terms of Service,
          our <Link href="/privacy-policy">Privacy Policy</Link>,{" "}
          <Link href="/security">Security Policy</Link>, and{" "}
          <Link href="/refund-policy">Refund &amp; Cancellation Policy</Link>.
        </p>
      </section>

      <section>
        <h2>2. Account Responsibility</h2>
        <ul>
          <li>You must provide accurate business and contact information when registering.</li>
          <li>You are responsible for safeguarding your login credentials and authorized team member access.</li>
          <li>Notify us immediately at <a href={`mailto:${SITE_CONTACT.email}`}>{SITE_CONTACT.email}</a> if you suspect unauthorized access to your account.</li>
        </ul>
      </section>

      <section>
        <h2>3. Use of the Platform &amp; GST Compliance</h2>
        <p>
          {SITE_FULL_NAME} provides software tools to generate invoices, track inventory, manage
          party ledgers, and summarize GST figures. While we strive for accuracy with Indian GST
          calculations, <strong>you remain solely responsible</strong> for verifying tax rates,
          HSN/SAC codes, GSTIN validity, e-invoice filings, and final statutory returns with a
          qualified Chartered Accountant (CA) or tax advisor.
        </p>
      </section>

      <section>
        <h2>4. Acceptable Use</h2>
        <ul>
          <li>Do not use the platform for unlawful, fraudulent, or misleading billing or tax evasion.</li>
          <li>Do not attempt to access another tenant&rsquo;s data, bypass authentication, or disrupt service availability.</li>
          <li>Do not upload malicious scripts, oversized payloads, or automated spam requests.</li>
        </ul>
      </section>

      <section>
        <h2>5. Data Ownership</h2>
        <p>
          You retain full ownership of all business records, customer lists, invoices, and reports
          you enter into {SITE_FULL_NAME}. We hold only the limited license needed to host, process,
          and display your data back to you to deliver the service.
        </p>
      </section>

      <section>
        <h2>6. Subscription Plans &amp; Availability</h2>
        <p>
          We offer a free starter plan alongside optional paid plans. Features, pricing, and limits
          may be updated with reasonable advance notice. We aim for high uptime but cannot guarantee
          uninterrupted availability during scheduled maintenance or upstream outages.
        </p>
      </section>

      <section>
        <h2>7. Limitation of Liability &amp; Governing Law</h2>
        <p>
          To the maximum extent permitted by law, {SITE_FULL_NAME} and {SITE_PARENT_NAME} shall not
          be liable for indirect, incidental, or consequential losses (including tax penalties arising
          from incorrect user inputs). These Terms are governed by the laws of India.
        </p>
      </section>

      <section>
        <h2>8. Contact Us</h2>
        <p>
          Questions regarding these Terms can be sent to{" "}
          <a href={`mailto:${SITE_CONTACT.email}`}>{SITE_CONTACT.email}</a> or{" "}
          <a href={SITE_CONTACT.phoneHref}>{SITE_CONTACT.phone}</a>.
        </p>
      </section>
    </LegalPageShell>
  );
}
