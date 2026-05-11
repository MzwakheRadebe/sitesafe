import { LegalPage, H2, P, UL, Notice } from "@/components/legal/legal-page";

export const metadata = { title: "Privacy Policy — SiteSafe" };

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Privacy Policy"
      effectiveDate="1 January 2026"
      intro="This policy explains what personal information SiteSafe collects, how we use it, and the rights you have under South African law."
    >
      <Notice>
        <strong>Template notice.</strong> This page is a working draft. It will be
        replaced with a final version reviewed by qualified counsel before SiteSafe
        is offered to paying customers. Do not rely on it as legal advice.
      </Notice>

      <H2>Who we are</H2>
      <P>
        SiteSafe (Pty) Ltd is a South African company providing health, safety and
        environment compliance software to subcontractors. We are the responsible
        party for the personal information described in this policy as defined in
        the Protection of Personal Information Act, 2013 (POPIA).
      </P>

      <H2>What we collect</H2>
      <UL>
        <li>Account details for users you create — name, work email, role assignment.</li>
        <li>Worker records you upload — names, clock numbers, job titles, masked ID numbers.</li>
        <li>Compliance documents — medicals, training certificates, site inductions and metadata about each.</li>
        <li>Operational logs — IP address, browser, login attempts, and changes you make in the application.</li>
      </UL>

      <H2>How we use it</H2>
      <P>
        We use this information solely to operate the service you've signed up for —
        running readiness checks, generating audit files, sending expiry notifications,
        and protecting accounts from unauthorised access. We do not sell personal
        information and we do not use it to train AI models.
      </P>

      <H2>Where it lives</H2>
      <P>
        Production data is stored in databases hosted in the European Union region of
        our infrastructure provider. We use row-level security so that data belonging
        to one customer is never accessible to another. Backups are encrypted at rest.
      </P>

      <H2>How long we keep it</H2>
      <P>
        While your account is active we keep your data for as long as you need it.
        On termination we delete or anonymise account data within 90 days, except
        where retention is required by law (for example, audit-trail records under
        the Occupational Health and Safety Act).
      </P>

      <H2>Your rights under POPIA</H2>
      <UL>
        <li>Access — request a copy of personal information we hold about you.</li>
        <li>Correction — ask us to fix anything inaccurate.</li>
        <li>Deletion — ask us to remove information no longer needed.</li>
        <li>Objection — object to processing on legitimate grounds.</li>
        <li>Complaint — lodge a complaint with the Information Regulator (South Africa).</li>
      </UL>

      <H2>Contact</H2>
      <P>
        Email <a href="mailto:privacy@sitesafe.co.za" style={{ color: "#9A3412" }} className="underline">privacy@sitesafe.co.za</a> for
        any privacy-related request, including POPIA Subject Access Requests.
      </P>
    </LegalPage>
  );
}
