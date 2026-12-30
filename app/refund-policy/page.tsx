import type { Metadata } from "next";
import { LegalPageShell } from "@/components/LegalPageShell";
import { SITE_CONTACT, SITE_FULL_NAME, SITE_PARENT_NAME, SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy",
  description: `Subscription cancellation, renewal, and refund policy for ${SITE_FULL_NAME} (${SITE_PARENT_NAME}).`,
  alternates: { canonical: "/refund-policy" },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/refund-policy`,
    title: `Refund & Cancellation Policy | ${SITE_FULL_NAME}`,
    description: `Clear cancellation and refund terms for ${SITE_FULL_NAME} plans.`,
  },
};

export default function RefundPolicyPage() {
  return (
    <LegalPageShell
      title="Refund & Cancellation Policy"
      badge="Billing Policy"
      subtitle={`Straightforward rules for cancellations, duplicate charges, and refunds on ${SITE_FULL_NAME}.`}
      lastUpdated="December 31, 2026"
      activePath="/refund-policy"
    >
      <section>
        <h2>1. Free Plan</h2>
        <p>
          Our Free Forever starter plan carries no subscription charge and can be discontinued at
          any time with zero cancellation fees.
        </p>
      </section>

      <section>
        <h2>2. Cancelling a Paid Subscription</h2>
        <p>
          If you upgrade to a paid plan, you may request cancellation before your next billing
          renewal date by emailing{" "}
          <a href={`mailto:${SITE_CONTACT.email}`}>{SITE_CONTACT.email}</a> or contacting{" "}
          <a href={SITE_CONTACT.phoneHref}>{SITE_CONTACT.phone}</a>. Once cancelled, your workspace
          retains access through the end of the current paid period and will not be billed again.
        </p>
      </section>

      <section>
        <h2>3. Refund Eligibility</h2>
        <ul>
          <li>
            <strong>Duplicate or Accidental Charges:</strong> 100% refundable upon verification if
            reported within 7 days of the transaction date.
          </li>
          <li>
            <strong>First-Time Annual/Monthly Subscriptions:</strong> Refund requests made within
            7 days of initial purchase may be considered if the service did not meet advertised
            functionality and support could not resolve the issue.
          </li>
          <li>
            <strong>Processing Timeline:</strong> Approved refunds are returned to the original
            payment method within 5–10 business days, depending on your bank or payment gateway.
          </li>
        </ul>
      </section>

      <section>
        <h2>4. How to Request a Refund</h2>
        <p>
          Email <a href={`mailto:${SITE_CONTACT.email}`}>{SITE_CONTACT.email}</a> from your
          registered account email with your business name, payment reference/invoice ID, and
          reason for the request. Operated by <strong>{SITE_PARENT_NAME}</strong>.
        </p>
      </section>
    </LegalPageShell>
  );
}
