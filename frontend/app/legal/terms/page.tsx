import { LegalPage, H2, P, UL, Notice } from "@/components/legal/legal-page";

export const metadata = { title: "Terms of Service — SiteSafe" };

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Terms of Service"
      effectiveDate="1 January 2026"
      intro="These terms govern your access to and use of the SiteSafe platform."
    >
      <Notice>
        <strong>Template notice.</strong> This page is a working draft pending
        review by qualified counsel. It is not yet a binding contract.
      </Notice>

      <H2>1. Service</H2>
      <P>
        SiteSafe is a software-as-a-service platform that helps subcontractors
        track worker compliance documents, run site readiness checks, and produce
        audit-ready files. Access is provided to organisations that have an active
        subscription or that we have invited to a demo.
      </P>

      <H2>2. Your account</H2>
      <UL>
        <li>You must keep your login credentials confidential.</li>
        <li>You are responsible for all activity under your account.</li>
        <li>Notify us immediately at <a href="mailto:security@sitesafe.co.za" style={{ color: "#9A3412" }} className="underline">security@sitesafe.co.za</a> if you suspect unauthorised access.</li>
      </UL>

      <H2>3. Acceptable use</H2>
      <P>
        You agree not to upload unlawful content, attempt to bypass access
        controls, reverse-engineer the platform, or use it to compete with us.
        See our <a href="/legal/acceptable-use" style={{ color: "#9A3412" }} className="underline">Acceptable Use Policy</a> for details.
      </P>

      <H2>4. Your data</H2>
      <P>
        You retain ownership of all data you upload. We process it solely to
        provide the service, in line with our <a href="/legal/privacy" style={{ color: "#9A3412" }} className="underline">Privacy Policy</a> and
        applicable South African law.
      </P>

      <H2>5. Service availability</H2>
      <P>
        We aim for 99.5% monthly uptime, excluding scheduled maintenance windows.
        We will publish status updates for any unplanned outages and notify
        affected administrators by email.
      </P>

      <H2>6. Termination</H2>
      <P>
        Either party may terminate the agreement on 30 days' notice. We may suspend
        an account immediately for material breach, abuse, or non-payment.
      </P>

      <H2>7. Limitation of liability</H2>
      <P>
        To the maximum extent permitted by South African law, SiteSafe's total
        liability is limited to the fees paid in the 12 months preceding the claim.
      </P>

      <H2>8. Governing law</H2>
      <P>
        These terms are governed by the laws of the Republic of South Africa and
        any disputes will be resolved in the courts of Johannesburg.
      </P>
    </LegalPage>
  );
}
