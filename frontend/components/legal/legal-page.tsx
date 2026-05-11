/**
 * Shared layout for legal/compliance pages.
 * Public, no auth, consistent typography with the homepage.
 */
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";

interface Props {
  eyebrow: string;
  title: string;
  effectiveDate: string;
  intro?: string;
  children: React.ReactNode;
}

export function LegalPage({ eyebrow, title, effectiveDate, intro, children }: Props) {
  return (
    <main className="min-h-screen" style={{ background: "#FAFAF7", color: "#1A1A1A" }}>

      {/* Top bar */}
      <header className="border-b" style={{ borderColor: "#E5E5E0" }}>
        <div className="max-w-5xl mx-auto px-8 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center">
            <div className="group inline-block">
              <div className="relative overflow-hidden rounded-md ring-1 ring-black/5 shadow-md
                              transition-all duration-500 ease-out
                              group-hover:shadow-lg group-hover:-translate-y-0.5">
                <Image src="/photos/minimal_logo_2.png" alt="SiteSafe — HSE Compliance"
                       width={1200} height={675}
                       className="h-16 w-auto block transition-transform duration-700 ease-out group-hover:scale-[1.03]" />
                <div className="pointer-events-none absolute inset-0"
                     style={{ boxShadow: "inset 0 0 14px rgba(0,0,0,0.16)" }} />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px]"
                     style={{ background: "linear-gradient(90deg, transparent, #9A3412, transparent)" }} />
              </div>
            </div>
          </Link>
          <Link href="/"
            className="inline-flex items-center gap-1.5 text-sm text-stone-700 hover:text-stone-900 transition-colors">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to home
          </Link>
        </div>
      </header>

      {/* Header block */}
      <section className="border-b" style={{ borderColor: "#E5E5E0" }}>
        <div className="max-w-3xl mx-auto px-8 py-16">
          <div className="text-[11px] font-semibold uppercase tracking-[0.22em]"
               style={{ color: "#9A3412" }}>{eyebrow}</div>
          <h1 className="font-serif text-4xl md:text-5xl font-bold leading-tight tracking-tight mt-5">
            {title}
          </h1>
          <div className="mt-6 text-sm text-stone-500">
            Effective {effectiveDate}
          </div>
          {intro && (
            <p className="mt-6 text-lg leading-relaxed text-stone-700">{intro}</p>
          )}
        </div>
      </section>

      {/* Body */}
      <article className="max-w-3xl mx-auto px-8 py-16">
        <div className="prose-legal">{children}</div>

        <div className="mt-16 pt-8 border-t text-sm text-stone-600"
             style={{ borderColor: "#E5E5E0" }}>
          Questions about this document? Email{" "}
          <a href="mailto:legal@sitesafe.co.za"
             className="underline hover:text-stone-900" style={{ color: "#9A3412" }}>
            legal@sitesafe.co.za
          </a>.
        </div>
      </article>

      {/* Footer */}
      <footer className="border-t" style={{ borderColor: "#E5E5E0" }}>
        <div className="max-w-5xl mx-auto px-8 py-6 flex flex-wrap justify-between gap-4 text-xs text-stone-500">
          <span>© {new Date().getFullYear()} SiteSafe (Pty) Ltd.</span>
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            <Link href="/legal/privacy"  className="hover:text-stone-900 transition-colors">Privacy</Link>
            <Link href="/legal/terms"    className="hover:text-stone-900 transition-colors">Terms</Link>
            <Link href="/legal/popia"    className="hover:text-stone-900 transition-colors">POPIA</Link>
            <Link href="/legal/cookies"  className="hover:text-stone-900 transition-colors">Cookies</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}

// ─── Section helpers ─────────────────────────────────────────────────────────
export function H2({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-serif text-2xl font-bold tracking-tight mt-12 mb-4 first:mt-0">
      {children}
    </h2>
  );
}

export function P({ children }: { children: React.ReactNode }) {
  return <p className="text-stone-700 leading-relaxed mb-4">{children}</p>;
}

export function UL({ children }: { children: React.ReactNode }) {
  return <ul className="list-disc pl-6 mb-4 space-y-1.5 text-stone-700 leading-relaxed">{children}</ul>;
}

export function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="my-6 p-4 text-sm text-stone-700"
         style={{ background: "#F4F3EE", border: "1px solid #E5E5E0", borderRadius: "2px" }}>
      {children}
    </div>
  );
}
