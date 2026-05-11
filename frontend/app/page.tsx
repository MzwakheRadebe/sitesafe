/**
 * Public landing page.
 * Industrial-corporate look — Avetta / ISNetworld inspired.
 *
 * Photo placeholders use Unsplash CDN URLs — swap for proprietary photography
 * when you have rights-cleared imagery.
 */
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check, ChevronRight, Quote, Mail, Phone, MapPin } from "lucide-react";

// Site photography — all served from /public/photos
const HERO_IMG = "/photos/ConstructionPic.jpg";
const TRIAGE_IMG = "/photos/Triage.jpg";
const PERMITS_IMG = "/photos/Permit.jpg";
const AUDIT_IMG = "/photos/Audit.jpg";
const CTA_IMG = "/photos/ConstructionPic.jpg";

export default function Home() {
  return (
    <main className="min-h-screen" style={{ background: "#FAFAF7", color: "#1A1A1A" }}>

      {/* ════════════ TOP BANNER — wide thin strip, logo fills, nav overlaid right ════════════ */}
      <header className="relative border-b overflow-hidden"
              style={{ borderColor: "#E5E5E0", height: "180px" }}>

        {/* Background: banner image fills the strip */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/photos/logo_4.png"
             alt=""
             aria-hidden="true"
             className="absolute inset-0 w-full h-full object-cover object-center" />

        {/* Right-side gradient overlay — keeps nav text readable without hiding the logo */}
        <div className="absolute inset-0 pointer-events-none"
             style={{ background: "linear-gradient(to left, rgba(10,22,40,0.85) 0%, rgba(10,22,40,0.55) 25%, rgba(10,22,40,0) 55%)" }} />

        {/* Nav content overlaid — z-30 so the links sit above the home click-target */}
        <div className="relative z-30 max-w-7xl mx-auto px-8 h-full flex items-center justify-end">

          <nav className="hidden md:flex items-center gap-8 text-[13px] font-semibold text-white mr-8">
            <a href="#solution"  className="hover:text-orange-300 transition-colors">Solution</a>
            <a href="#how"       className="hover:text-orange-300 transition-colors">How it works</a>
            <a href="#customers" className="hover:text-orange-300 transition-colors">Customers</a>
            <a href="#contact"   className="hover:text-orange-300 transition-colors">Contact</a>
          </nav>

          <div className="flex items-center gap-3">
            <Link href="/login"
              className="hidden sm:inline-flex text-[13px] font-semibold text-white hover:text-orange-300 px-3 py-2 transition-colors">
              Sign in
            </Link>
            <Link href="/login"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-[13px] font-semibold text-white transition-colors shadow-lg"
              style={{ background: "#9A3412", borderRadius: "2px" }}>
              Request access <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Click-to-home target — limited to LEFT 55% so it doesn't cover the nav links on the right */}
        <Link href="/" aria-label="SiteSafe — Home"
              className="absolute inset-y-0 left-0 w-[55%] z-10">
          <span className="sr-only">SiteSafe — HSE Compliance</span>
        </Link>
      </header>

      {/* ════════════ HERO — split: copy left, real site photo right ════════════ */}
      <section className="border-b" style={{ borderColor: "#E5E5E0" }}>
        <div className="max-w-7xl mx-auto px-8 py-20 grid lg:grid-cols-12 gap-12 items-center">

          {/* Copy column */}
          <div className="lg:col-span-6">
            <div className="text-[11px] font-semibold uppercase tracking-[0.22em]"
              style={{ color: "#9A3412" }}>
              For South African subcontractors &amp; safety teams
            </div>

            <h1 className="font-serif text-5xl md:text-6xl font-bold leading-[1.05] tracking-tight mt-6">
              Compliance that doesn't stop your crew at the gate.
            </h1>

            <p className="mt-7 text-lg leading-relaxed text-stone-700 max-w-2xl">
              SiteSafe is built for every subcontractor working on construction sites,
              power stations, mines, refineries and industrial plants — anywhere
              workers need cleared documents to walk through the gate. One source of
              truth for medicals, training, inductions and permits.
            </p>

            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/login"
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white transition-colors"
                style={{ background: "#1A1A1A", borderRadius: "2px" }}>
                Sign in to demo <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#solution"
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold transition-colors hover:bg-stone-100"
                style={{ border: "1px solid #1A1A1A", color: "#1A1A1A", borderRadius: "2px" }}>
                Explore the platform <ChevronRight className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Photo column — the construction shot speaks for itself */}
          <div className="lg:col-span-6">
            <div className="relative aspect-[4/3] overflow-hidden"
              style={{
                borderRadius: "2px",
                boxShadow: "0 24px 48px -12px rgba(10,22,40,0.35), 0 0 0 1px rgba(0,0,0,0.06)",
              }}>

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={HERO_IMG} alt="Construction site"
                className="absolute inset-0 w-full h-full object-cover" />

              {/* Subtle dark gradient at the bottom only — for the caption strip */}
              <div className="absolute inset-x-0 bottom-0 h-24 pointer-events-none"
                style={{ background: "linear-gradient(to top, rgba(5,13,28,0.75), transparent)" }} />

              {/* Burnt-orange corner ticks — technical-drawing feel */}
              <CornerTick className="top-3 left-3" dir="tl" />
              <CornerTick className="top-3 right-3" dir="tr" />
              <CornerTick className="bottom-3 left-3" dir="bl" />
              <CornerTick className="bottom-3 right-3" dir="br" />

              {/* Bottom caption strip — like a technical drawing label */}
              <div className="absolute bottom-0 inset-x-0 px-5 py-3 flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-white/90">
                <span>Worksite · ZA</span>
                <span style={{ color: "#f97316" }}>HSE Compliance · v1.0</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════ VALUE PROPS — DARK ════════════ */}
      <section style={{ background: "#0A1628", color: "white" }}>
        <div className="max-w-7xl mx-auto px-8 py-20">
          <div className="max-w-3xl mb-14">
            <div className="text-[11px] font-semibold uppercase tracking-[0.22em]"
              style={{ color: "#F97316" }}>What you get</div>
            <h2 className="font-serif text-3xl md:text-4xl font-bold leading-tight tracking-tight mt-5">
              Built for the way safety teams actually work.
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-10">
            <ValueProp
              title="No more spreadsheet Sundays"
              body="Stop reconciling expiry dates against a gate list every weekend. SiteSafe surfaces what's expiring, what's expired, and what's pending review the moment a document is uploaded." />
            <ValueProp
              title="Catch problems before the gate"
              body="Pick a crew, a site and a date window — get a per-worker verdict in under a second, with the exact document blocking each worker. Fix it from the office, not the parking lot." />
            <ValueProp
              title="An audit trail you can hand over"
              body="One-click HSE file PDFs and per-worker compliance certificates. Every change is timestamped and attributed, so handing over to a principal contractor takes minutes, not days." />
          </div>
        </div>
      </section>

      {/* ════════════ SOLUTION — CENTERED INTRO + bordered feature columns ════════════ */}
      <section id="solution" className="border-b" style={{ borderColor: "#E5E5E0" }}>
        <div className="max-w-7xl mx-auto px-8 py-24">

          {/* Centered intro */}
          <div className="max-w-3xl mx-auto mb-16 text-center">
            <div className="text-[11px] font-semibold uppercase tracking-[0.22em]"
              style={{ color: "#9A3412" }}>The platform</div>
            <h2 className="font-serif text-4xl md:text-5xl font-bold leading-tight tracking-tight mt-5">
              Three things every safety officer fights with — solved.
            </h2>
          </div>

          {/* Bordered feature cards */}
          <div className="grid md:grid-cols-3 gap-6">
            <Feature
              img={TRIAGE_IMG}
              eyebrow="01 — Triage"
              title="Spot expiries before they bite."
              body="A single dashboard ranks what's already expired, what's due in your default lead time, and what's awaiting approval. Snooze items you've already actioned. No more spreadsheet reconciliation on Sunday night."
              points={["Red / amber / yellow buckets", "Per-document snooze", "Live since the last upload"]}
            />
            <Feature
              img={PERMITS_IMG}
              eyebrow="02 — Permits"
              title="Don't raise permits that get rejected."
              body="Eligibility check runs the proposed crew, work type and date window against every required document. You see green/amber/red per worker, with the exact reason a worker is blocked, before the permit reaches the principal contractor."
              points={["Pre-submit eligibility engine", "Per-worker reason codes", "Industry-aligned permit types"]}
            />
            <Feature
              img={AUDIT_IMG}
              eyebrow="03 — Audit"
              title="Audit-ready in three clicks."
              body="Generate the full HSE file PDF for any site — workers, documents, inductions, recent permits, watermarked with the requester. Or pull a single-worker compliance certificate for the next gate inspection."
              points={["A4 print-ready PDF", "Watermarked & timestamped", "Immutable audit trail"]}
            />
          </div>
        </div>
      </section>

      {/* ════════════ HOW IT WORKS ════════════ */}
      <section id="how" className="border-b" style={{ borderColor: "#E5E5E0", background: "#F4F3EE" }}>
        <div className="max-w-7xl mx-auto px-8 py-24">
          <div className="grid lg:grid-cols-12 gap-12">
            <div className="lg:col-span-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.22em]"
                style={{ color: "#9A3412" }}>Implementation</div>
              <h2 className="font-serif text-4xl md:text-5xl font-bold leading-tight tracking-tight mt-5">
                A safety officer's first week.
              </h2>
              <p className="mt-6 text-stone-700 leading-relaxed">
                No consultants. No multi-month rollout. Onboarding is hands-on and
                designed to be done by the person who'll actually use the system.
              </p>
            </div>

            <div className="lg:col-span-8">
              <ol className="space-y-0">
                <Step n="01" title="Add your team & roster"
                  body="Office staff get accounts. Field workers stay as records — no logins for the people on the tools. CSV import is supported." />
                <Step n="02" title="Capture documents"
                  body="Upload medicals, training certs, inductions and company docs. Each goes through approval queue with reason-coded rejection if needed." />
                <Step n="03" title="Run readiness checks"
                  body="Pick a crew, a site and a date window. Get a per-worker verdict in under a second, with the document-level reason for any block." />
                <Step n="04" title="Generate the proof"
                  body="HSE file PDF for the site visit. Compliance certificate per worker. Audit log of every change, queryable by anyone with the right role." />
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════ TESTIMONIAL ════════════ */}
      <section id="customers" className="border-b" style={{ borderColor: "#E5E5E0" }}>
        <div className="max-w-4xl mx-auto px-8 py-24 text-center">
          <Quote className="h-10 w-10 mx-auto mb-8" style={{ color: "#9A3412" }} strokeWidth={1.5} />
          <blockquote className="font-serif text-3xl md:text-4xl font-medium leading-snug tracking-tight">
            "We used to lose a full day every two weeks reconciling expiries against the
            principal contractor's gate list. SiteSafe collapsed that into the first ten
            minutes of every Monday."
          </blockquote>
          <div className="mt-10">
            <div className="font-semibold">Lerato M.</div>
            <div className="text-sm text-stone-600 mt-1">SHE Manager · 180-worker electrical subcontractor</div>
          </div>
        </div>
      </section>

      {/* ════════════ CONTACT US ════════════ */}
      <section id="contact" className="border-b" style={{ borderColor: "#E5E5E0", background: "#F4F3EE" }}>
        <div className="max-w-7xl mx-auto px-8 py-24 grid lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.22em]"
              style={{ color: "#9A3412" }}>Contact us</div>
            <h2 className="font-serif text-4xl md:text-5xl font-bold leading-tight tracking-tight mt-5">
              Talk to a real person.
            </h2>
            <p className="mt-6 text-stone-700 leading-relaxed max-w-lg">
              Whether you're running compliance for ten workers or a thousand,
              we'll show you SiteSafe with your own paperwork. No deck, no demo
              script — just your real-world questions.
            </p>
          </div>

          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-5">
            <ContactCard icon={Mail} label="Email"
              primary="hello@sitesafe.co.za"
              secondary="Reply within 1 business day."
              href="mailto:hello@sitesafe.co.za" />
            <ContactCard icon={Phone} label="Phone"
              primary="+27 11 234 5678"
              secondary="Mon–Fri · 08:00–17:00 SAST"
              href="tel:+27112345678" />
            <ContactCard icon={MapPin} label="Office"
              primary="Sandton, Johannesburg"
              secondary="By appointment only"
              href="#" />
            <ContactCard icon={ArrowRight} label="Demo"
              primary="Try the live demo"
              secondary="Seeded data, no signup"
              href="/login" />
          </div>
        </div>
      </section>

      {/* ════════════ FINAL CTA ════════════ */}
      <section className="relative">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={CTA_IMG} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0" style={{ background: "rgba(10,22,40,0.85)" }} />
        </div>
        <div className="relative max-w-7xl mx-auto px-8 py-24 grid lg:grid-cols-12 gap-12 items-center text-white">
          <div className="lg:col-span-7">
            <h2 className="font-serif text-4xl md:text-5xl font-bold leading-tight tracking-tight">
              Stop losing shifts to paperwork.
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-stone-300 max-w-2xl">
              See SiteSafe with seeded demo data — six workers, three sites, real
              expiry forecasting. No credit card, no install.
            </p>
          </div>
          <div className="lg:col-span-5 flex flex-wrap gap-3 lg:justify-end">
            <Link href="/login"
              className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white transition-colors"
              style={{ background: "#9A3412", borderRadius: "2px" }}>
              Sign in to demo <ArrowRight className="h-4 w-4" />
            </Link>
            <a href="mailto:hello@sitesafe.co.za"
              className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold transition-colors hover:bg-white/10"
              style={{ border: "1px solid rgba(255,255,255,0.3)", borderRadius: "2px" }}>
              Talk to us
            </a>
          </div>
        </div>
      </section>

      {/* ════════════ FOOTER ════════════ */}
      <footer style={{ background: "#FAFAF7" }}>
        <div className="max-w-7xl mx-auto px-8 py-16 grid md:grid-cols-12 gap-10 border-b"
          style={{ borderColor: "#E5E5E0" }}>

          {/* Brand block */}
          <div className="md:col-span-5">
            <div className="group inline-block">
              <div className="relative overflow-hidden rounded-md ring-1 ring-black/5 shadow-lg
                              transition-all duration-500 ease-out
                              group-hover:shadow-xl group-hover:-translate-y-0.5">
                <Image src="/photos/minimal_logo_2.png" alt="SiteSafe — HSE Compliance"
                  width={1200} height={675}
                  className="h-20 w-auto block transition-transform duration-700 ease-out group-hover:scale-[1.03]" />
                <div className="pointer-events-none absolute inset-0"
                     style={{ boxShadow: "inset 0 0 18px rgba(0,0,0,0.15)" }} />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px]"
                     style={{ background: "linear-gradient(90deg, transparent, #9A3412, transparent)" }} />
              </div>
            </div>
            <p className="mt-5 text-sm text-stone-600 leading-relaxed max-w-sm">
              HSE compliance management for South African subcontractors across
              construction, energy, mining and industrial sectors.
            </p>
            <div className="mt-5 text-xs text-stone-500">
              <div>SiteSafe (Pty) Ltd · Reg. 2026/000000/07</div>
              <div className="mt-1">Sandton, Johannesburg, South Africa</div>
            </div>
          </div>

          <FooterCol heading="Platform" items={[
            ["Solution", "#solution"],
            ["How it works", "#how"],
            ["Contact", "#contact"],
            ["Sign in", "/login"],
          ]} />

          <FooterCol heading="Legal" items={[
            ["Privacy policy", "/legal/privacy"],
            ["Terms of service", "/legal/terms"],
            ["POPIA notice", "/legal/popia"],
            ["Cookie policy", "/legal/cookies"],
            ["Acceptable use", "/legal/acceptable-use"],
          ]} />

          <FooterCol heading="Compliance" items={[
            ["Security overview", "/compliance/security"],
          ]} />
        </div>

        {/* Bottom bar */}
        <div className="max-w-7xl mx-auto px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-stone-500">
          <div>© {new Date().getFullYear()} SiteSafe (Pty) Ltd. All rights reserved.</div>
          <div className="flex flex-wrap gap-x-6 gap-y-1">
            <Link href="/legal/privacy" className="hover:text-stone-900 transition-colors">Privacy</Link>
            <Link href="/legal/terms" className="hover:text-stone-900 transition-colors">Terms</Link>
            <Link href="/legal/cookies" className="hover:text-stone-900 transition-colors">Cookies</Link>
            <span>POPIA-aligned</span>
            <span>Built in South Africa</span>
          </div>
        </div>
      </footer>
    </main>
  );
}

// ═════════════════════════ Helpers ═════════════════════════

function CornerTick({ className = "", dir }:
  { className?: string; dir: "tl" | "tr" | "bl" | "br" }) {
  // Burnt-orange L-shaped corner tick, rotated per corner.
  // Adds a technical-drawing feel to the dark hero panel.
  const rot = {
    tl: "rotate(0deg)", tr: "rotate(90deg)",
    br: "rotate(180deg)", bl: "rotate(270deg)"
  }[dir];
  return (
    <div className={`absolute h-5 w-5 ${className}`} style={{ transform: rot }}>
      <span className="block absolute top-0 left-0 h-[2px] w-5" style={{ background: "#f97316" }} />
      <span className="block absolute top-0 left-0 w-[2px] h-5" style={{ background: "#f97316" }} />
    </div>
  );
}

function ValueProp({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <div className="h-px w-12 mb-5" style={{ background: "#F97316" }} />
      <h3 className="font-serif text-xl font-bold tracking-tight leading-tight">{title}</h3>
      <p className="mt-3 text-sm leading-relaxed" style={{ color: "#CBD5E1" }}>{body}</p>
    </div>
  );
}

function Feature({
  img, eyebrow, title, body, points,
}: {
  img: string; eyebrow: string; title: string; body: string; points: string[];
}) {
  return (
    <div className="bg-white p-7 flex flex-col"
      style={{ border: "1px solid #E5E5E0", borderRadius: "2px" }}>
      <div className="aspect-[3/2] overflow-hidden mb-6 -mx-7 -mt-7"
        style={{
          borderTopLeftRadius: "2px", borderTopRightRadius: "2px",
          borderBottom: "1px solid #E5E5E0"
        }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img} alt="" className="w-full h-full object-cover" />
      </div>
      <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-500">{eyebrow}</div>
      <h3 className="font-serif text-2xl font-bold leading-tight tracking-tight mt-3">{title}</h3>
      <p className="mt-3 text-sm leading-relaxed text-stone-700">{body}</p>
      <ul className="mt-5 space-y-2">
        {points.map((p, i) => (
          <li key={i} className="flex items-start gap-2.5 text-sm text-stone-700">
            <Check className="h-4 w-4 mt-0.5 shrink-0" style={{ color: "#9A3412" }} strokeWidth={2.5} />
            <span>{p}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Step({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <li className="flex gap-6 py-7 border-t" style={{ borderColor: "#E5E5E0" }}>
      <div className="font-serif text-3xl font-bold tabular-nums shrink-0 w-14"
        style={{ color: "#9A3412" }}>
        {n}
      </div>
      <div>
        <h3 className="font-serif text-xl font-bold tracking-tight">{title}</h3>
        <p className="mt-2 text-sm text-stone-700 leading-relaxed max-w-xl">{body}</p>
      </div>
    </li>
  );
}

function ContactCard({
  icon: Icon, label, primary, secondary, href,
}: {
  icon: any; label: string; primary: string; secondary: string; href: string;
}) {
  return (
    <a href={href}
      className="block p-6 bg-white transition-all hover:-translate-y-0.5"
      style={{
        border: "1px solid #E5E5E0", borderRadius: "2px",
        boxShadow: "0 1px 2px rgba(0,0,0,0.02)"
      }}>
      <div className="flex items-center gap-2.5">
        <div className="h-9 w-9 grid place-items-center"
          style={{ background: "#9A3412", borderRadius: "2px" }}>
          <Icon className="h-4 w-4 text-white" strokeWidth={2.2} />
        </div>
        <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone-500">
          {label}
        </div>
      </div>
      <div className="mt-4 font-serif text-lg font-bold leading-tight tracking-tight">{primary}</div>
      <div className="mt-1 text-xs text-stone-600">{secondary}</div>
    </a>
  );
}

function FooterCol({ heading, items }: { heading: string; items: [string, string][] }) {
  return (
    <div className="md:col-span-3">
      <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-500 mb-4">{heading}</div>
      <ul className="space-y-2.5">
        {items.map(([label, href]) => (
          <li key={href + label}>
            <Link href={href as any}
              className="text-sm text-stone-700 hover:text-stone-900 transition-colors">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
