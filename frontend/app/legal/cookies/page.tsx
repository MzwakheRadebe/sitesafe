import { LegalPage, H2, P, UL, Notice } from "@/components/legal/legal-page";

export const metadata = { title: "Cookie Policy — SiteSafe" };

export default function CookiesPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Cookie Policy"
      effectiveDate="1 January 2026"
      intro="What SiteSafe stores in your browser, and why."
    >
      <Notice>
        <strong>Template notice.</strong> This page is a working draft.
      </Notice>

      <H2>Strictly necessary</H2>
      <P>
        These keep you signed in and remember your role. Without them the
        application cannot function. They cannot be disabled.
      </P>
      <UL>
        <li><code>ss_access</code> — your short-lived access token (JWT).</li>
        <li><code>ss_refresh</code> — your refresh token, used to keep your session alive.</li>
      </UL>

      <H2>Functional</H2>
      <P>
        We do not currently use any functional, analytics, or advertising
        cookies. If that ever changes we will update this page and ask for
        consent before setting them.
      </P>

      <H2>Third parties</H2>
      <P>
        SiteSafe does not embed third-party tracking scripts. We do not use
        Google Analytics, Facebook Pixel, or similar tools.
      </P>
    </LegalPage>
  );
}
