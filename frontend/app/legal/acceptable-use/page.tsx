import { LegalPage, H2, P, UL, Notice } from "@/components/legal/legal-page";

export const metadata = { title: "Acceptable Use Policy — SiteSafe" };

export default function AcceptableUsePage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Acceptable Use Policy"
      effectiveDate="1 January 2026"
      intro="What you can and cannot do with the SiteSafe platform."
    >
      <Notice>
        <strong>Template notice.</strong> This page is a working draft.
      </Notice>

      <H2>You may not</H2>
      <UL>
        <li>Upload content that is unlawful, infringing, or that you do not have rights to.</li>
        <li>Attempt to gain unauthorised access to other tenants' data.</li>
        <li>Reverse-engineer, decompile, or copy the platform's source code.</li>
        <li>Run automated scrapers, crawlers, or load-test scripts without written permission.</li>
        <li>Use the platform to send spam, phishing emails, or unwanted bulk communication.</li>
        <li>Resell or sublicense access to your account.</li>
      </UL>

      <H2>Document content</H2>
      <P>
        Compliance documents you upload should relate to legitimate health, safety
        and environment evidence — medicals, training certificates, inductions,
        permits, and similar. Do not upload personal documents unrelated to the
        worker's HSE compliance.
      </P>

      <H2>Reporting abuse</H2>
      <P>
        If you suspect another user is misusing the platform, email{" "}
        <a href="mailto:abuse@sitesafe.co.za" style={{ color: "#9A3412" }} className="underline">
          abuse@sitesafe.co.za
        </a> with the details.
      </P>

      <H2>Consequences</H2>
      <P>
        Violations may result in immediate account suspension, content removal, and
        in serious cases, referral to law enforcement. Where damage has occurred we
        may seek recovery of costs.
      </P>
    </LegalPage>
  );
}
