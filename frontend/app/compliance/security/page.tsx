import { LegalPage, H2, P, UL, Notice } from "@/components/legal/legal-page";

export const metadata = { title: "Security Overview — SiteSafe" };

export default function SecurityPage() {
  return (
    <LegalPage
      eyebrow="Compliance"
      title="Security Overview"
      effectiveDate="1 January 2026"
      intro="How SiteSafe protects your worker data, documents and audit trail."
    >
      <Notice>
        <strong>Template notice.</strong> This page describes our intended
        security posture for production. The local demo environment uses
        relaxed dev defaults.
      </Notice>

      <H2>Authentication</H2>
      <UL>
        <li>JWT-based sign-in with short-lived access tokens (15 minutes) and refresh tokens.</li>
        <li>Account lockout after repeated failed sign-ins (django-axes).</li>
        <li>Optional TOTP two-factor authentication for administrators.</li>
        <li>Passwords hashed with Argon2id.</li>
      </UL>

      <H2>Tenant isolation</H2>
      <P>
        Every database row carries a tenant ID. Postgres row-level security
        enforces that a query in one tenant's session cannot read or write
        data belonging to another tenant — even if application code has a bug.
      </P>

      <H2>Encryption</H2>
      <UL>
        <li>TLS 1.2+ for all traffic in transit.</li>
        <li>Database and document storage encrypted at rest (AES-256).</li>
        <li>Backups encrypted with separate keys, retained for 30 days.</li>
      </UL>

      <H2>Access control</H2>
      <UL>
        <li>Role-based access: Company Admin, Site Manager, Safety Officer, Site Rep, Supervisor.</li>
        <li>Field workers do not have logins — they exist as records, not user accounts.</li>
        <li>Every change is logged in an immutable audit trail with who, what, when.</li>
      </UL>

      <H2>Hosting</H2>
      <P>
        Production runs on infrastructure hosted in the European Union, recognised
        by the South African Information Regulator as offering adequate protection
        for cross-border transfers.
      </P>

      <H2>Reporting a vulnerability</H2>
      <P>
        We welcome responsible disclosure. Email{" "}
        <a href="mailto:security@sitesafe.co.za" style={{ color: "#9A3412" }} className="underline">
          security@sitesafe.co.za
        </a> with details. We commit to acknowledging within 2 business days.
      </P>
    </LegalPage>
  );
}
