import type { Metadata } from "next";
import { LegalPageShell } from "@/components/LegalPageShell";
import { SITE_CONTACT, SITE_FULL_NAME, SITE_PARENT_NAME, SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Security & Data Protection Policy",
  description: `Security controls, encryption, authentication safeguards, and responsible disclosure policy for ${SITE_FULL_NAME}.`,
  alternates: { canonical: "/security" },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/security`,
    title: `Security & Data Protection | ${SITE_FULL_NAME}`,
    description: `How ${SITE_FULL_NAME} protects your business billing, inventory, and ledger data.`,
  },
};

export default function SecurityPolicyPage() {
  return (
    <LegalPageShell
      title="Security & Data Protection"
      badge="Security Policy"
      subtitle={`Technical and organizational safeguards protecting every workspace on ${SITE_FULL_NAME}.`}
      lastUpdated="December 31, 2026"
      activePath="/security"
    >
      <section>
        <h2>1. Encryption in Transit &amp; Secure Sessions</h2>
        <ul>
          <li>All traffic to <a href={SITE_CONTACT.website}>{SITE_CONTACT.websiteLabel}</a> is enforced over HTTPS/TLS with Strict Transport Security (HSTS).</li>
          <li>User sessions use signed JWTs stored in <code>HttpOnly</code>, <code>SameSite=Lax</code>, and <code>Secure</code> cookies (in production).</li>
          <li>Standard security headers protect against clickjacking (<code>X-Frame-Options: DENY</code>), MIME sniffing, and unauthorized browser permissions.</li>
        </ul>
      </section>

      <section>
        <h2>2. Authentication &amp; Multi-Tenant Isolation</h2>
        <ul>
          <li>Passwords are protected using salted <strong>bcrypt</strong> hashing (never stored in plaintext).</li>
          <li>Optional Google Sign-In uses OAuth 2.0 with CSRF state validation and verified email enforcement.</li>
          <li>Every API endpoint enforces server-side authentication and strict tenant scoping so businesses can only view or edit their own clients, invoices, inventory, expenses, and ledgers.</li>
          <li>Auth and OTP endpoints enforce rate limiting and failed-attempt lockouts to guard against brute-force abuse.</li>
        </ul>
      </section>

      <section>
        <h2>3. Responsible Vulnerability Disclosure</h2>
        <p>
          If you discover a potential security vulnerability in {SITE_FULL_NAME} ({SITE_PARENT_NAME}),
          please report it privately to{" "}
          <a href={`mailto:${SITE_CONTACT.email}`}>{SITE_CONTACT.email}</a> with reproduction
          details before sharing it publicly. Do not access or modify data belonging to other users.
          We appreciate good-faith security research and will respond promptly.
        </p>
      </section>

      <section>
        <h2>4. Security Contact</h2>
        <ul>
          <li><strong>Email:</strong> <a href={`mailto:${SITE_CONTACT.email}`}>{SITE_CONTACT.email}</a></li>
          <li><strong>Phone:</strong> <a href={SITE_CONTACT.phoneHref}>{SITE_CONTACT.phone}</a></li>
          <li><strong>Website:</strong> <a href={SITE_CONTACT.website}>{SITE_CONTACT.websiteLabel}</a></li>
        </ul>
      </section>
    </LegalPageShell>
  );
}
