import { LegalPage, H2, P, UL, Notice } from "@/components/legal/legal-page";

export const metadata = { title: "POPIA Notice — SiteSafe" };

export default function PopiaPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="POPIA Notice"
      effectiveDate="1 January 2026"
      intro="A plain-language summary of how SiteSafe complies with the Protection of Personal Information Act, 2013."
    >
      <Notice>
        <strong>Template notice.</strong> This page is a working draft pending
        review by a Privacy Officer registered with the Information Regulator.
      </Notice>

      <H2>Our obligations as a Responsible Party</H2>
      <UL>
        <li>Process personal information lawfully, fairly and transparently.</li>
        <li>Collect only what is necessary for the stated purpose.</li>
        <li>Keep information accurate and up to date.</li>
        <li>Hold information securely and only for as long as needed.</li>
        <li>Allow data subjects to access and correct their information.</li>
      </UL>

      <H2>Information Officer</H2>
      <P>
        Our designated Information Officer can be reached at{" "}
        <a href="mailto:privacy@sitesafe.co.za" style={{ color: "#9A3412" }} className="underline">privacy@sitesafe.co.za</a>.
        We respond to verified Subject Access Requests within 30 days.
      </P>

      <H2>Cross-border transfers</H2>
      <P>
        Production data is hosted in the European Union, which the South African
        Information Regulator recognises as offering adequate protection.
      </P>

      <H2>Information Regulator</H2>
      <P>
        If you believe we have not handled your personal information appropriately,
        you may lodge a complaint with the Information Regulator of South Africa at{" "}
        <a href="https://inforegulator.org.za" target="_blank" rel="noopener"
           style={{ color: "#9A3412" }} className="underline">inforegulator.org.za</a>.
      </P>

      <H2>Related documents</H2>
      <UL>
        <li><a href="/legal/privacy"   style={{ color: "#9A3412" }} className="underline">Privacy Policy</a> — full detail of what we collect.</li>
        <li><a href="/legal/cookies"   style={{ color: "#9A3412" }} className="underline">Cookie Policy</a> — what we set in your browser.</li>
        <li><a href="/compliance/security" style={{ color: "#9A3412" }} className="underline">Security Overview</a> — how we protect data.</li>
      </UL>
    </LegalPage>
  );
}
