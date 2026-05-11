"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { KeyRound, ArrowLeft, ArrowRight } from "lucide-react";

const Schema = z.object({
  email:    z.string().email("Enter a valid email."),
  password: z.string().min(1, "Enter your password."),
});
type Values = z.infer<typeof Schema>;

const API  = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";
const DEMO = process.env.NEXT_PUBLIC_DEMO === "1";

const DEMO_PASSWORD = "demo1234demo";
const DEMO_ACCOUNTS = [
  { email: "demo@sitesafe.local",       label: "Demo Officer — super admin" },
  { email: "admin@sitesafe.local",      label: "Company Admin — manages team + everything" },
  { email: "officer@sitesafe.local",    label: "Safety Officer — day-to-day compliance" },
  { email: "manager@sitesafe.local",    label: "Site Manager — same access as Company Admin" },
  { email: "rep@sitesafe.local",        label: "Site Rep — same access as Safety Officer" },
  { email: "supervisor@sitesafe.local", label: "Supervisor — Permits page only" },
];

const SIDE_IMG = "https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=1200&auto=format&fit=crop&q=80";

export default function LoginPage() {
  const [serverErr,  setServerErr]  = useState<string | null>(null);
  const [demoChoice, setDemoChoice] = useState(DEMO_ACCOUNTS[0].email);

  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } =
    useForm<Values>({ resolver: zodResolver(Schema) });

  async function onSubmit(v: Values) {
    setServerErr(null);
    const res = await fetch(`${API}/auth/token/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(v),
    });
    if (!res.ok) {
      if (res.status === 403) {
        const body = await res.json().catch(() => ({}));
        if (body?.error?.code === "account_locked") {
          setServerErr(body.error.message ?? "Account temporarily locked. Try again later.");
          return;
        }
      }
      setServerErr("That email and password combination didn't work. Try again.");
      return;
    }
    const { access, refresh } = await res.json();
    localStorage.setItem("ss_access", access);
    localStorage.setItem("ss_refresh", refresh);
    window.location.href = "/triage";
  }

  function fillDemo(email: string) {
    setDemoChoice(email);
    setValue("email",    email,         { shouldValidate: true });
    setValue("password", DEMO_PASSWORD, { shouldValidate: true });
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2" style={{ background: "#FAFAF7" }}>

      {/* ── Left: form column ── */}
      <div className="flex flex-col px-8 sm:px-16 py-10 lg:py-16">
        <Link href="/"
          className="inline-flex items-center gap-1.5 text-sm text-stone-600 hover:text-stone-900 transition-colors mb-12">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to home
        </Link>

        <div className="flex-1 flex flex-col justify-center max-w-md w-full mx-auto">
          {/* Logo container — fixed "blue box" frame, centered */}
          <div className="mb-10 group self-center">
            <div className="relative w-64 h-36 overflow-hidden rounded-lg ring-1 ring-black/10 shadow-xl
                            transition-all duration-500 ease-out
                            group-hover:shadow-2xl group-hover:-translate-y-0.5">
              <Image src="/photos/minimal_logo_2.png" alt="SiteSafe — HSE Compliance"
                     width={1200} height={675}
                     className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                     priority />
              {/* Soft edge vignette so the rectangle disappears into the page */}
              <div className="pointer-events-none absolute inset-0"
                   style={{ boxShadow: "inset 0 0 24px rgba(0,0,0,0.25)" }} />
              {/* Burnt-orange shimmer line at the bottom — branded accent */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px]"
                   style={{ background: "linear-gradient(90deg, transparent, #9A3412, transparent)" }} />
            </div>
          </div>

          <h1 className="font-serif text-4xl font-bold tracking-tight leading-tight">
            Sign in to your account
          </h1>
          <p className="mt-3 text-stone-600">
            Use your work email and the password your administrator issued.
          </p>

          {DEMO && (
            <div className="mt-8 p-4 text-sm space-y-2.5 text-center"
                 style={{ border: "1px solid #E5E5E0", background: "#F4F3EE", borderRadius: "2px" }}>
              <div className="flex items-center justify-center gap-2 font-semibold" style={{ color: "#9A3412" }}>
                <KeyRound className="h-4 w-4" /> Demo accounts
              </div>
              <select
                value={demoChoice}
                onChange={e => fillDemo(e.target.value)}
                className="block w-full px-3 py-2 text-sm bg-white text-center"
                style={{ border: "1px solid #E5E5E0", borderRadius: "2px" }}
              >
                {DEMO_ACCOUNTS.map(a => (
                  <option key={a.email} value={a.email}>{a.label}</option>
                ))}
              </select>
              <p className="text-stone-600 text-xs">
                Pick a role — credentials auto-fill. Password: <code className="font-mono">{DEMO_PASSWORD}</code>
              </p>
            </div>
          )}

          <form className="mt-8 space-y-5" onSubmit={handleSubmit(onSubmit)}>
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-[0.15em] text-stone-700">
                Email
              </span>
              <input
                type="email"
                autoComplete="email"
                className="mt-2 block w-full px-3.5 py-3 text-sm bg-white focus:outline-none transition-colors"
                style={{ border: "1px solid #D6D3CE", borderRadius: "2px" }}
                {...register("email")}
              />
              {errors.email && (
                <p className="text-xs text-red-600 mt-1.5">{errors.email.message}</p>
              )}
            </label>

            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-[0.15em] text-stone-700">
                Password
              </span>
              <input
                type="password"
                autoComplete="current-password"
                className="mt-2 block w-full px-3.5 py-3 text-sm bg-white focus:outline-none transition-colors"
                style={{ border: "1px solid #D6D3CE", borderRadius: "2px" }}
                {...register("password")}
              />
            </label>

            {serverErr && (
              <p className="text-sm text-red-700 px-3 py-2.5"
                 style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: "2px" }}>
                {serverErr}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 w-full px-4 py-3.5 text-sm font-semibold text-white transition-colors disabled:opacity-60"
              style={{ background: "#1A1A1A", borderRadius: "2px" }}
            >
              {isSubmitting ? "Signing in…" : <>Sign in <ArrowRight className="h-4 w-4" /></>}
            </button>
          </form>

          <p className="mt-10 pt-6 border-t text-xs text-stone-500"
             style={{ borderColor: "#E5E5E0" }}>
            By signing in you agree to SiteSafe's terms of service and acknowledge our
            POPIA-aligned data handling.
          </p>
        </div>
      </div>

      {/* ── Right: photographic panel with quote ── */}
      <div className="hidden lg:block relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={SIDE_IMG} alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0" style={{ background: "rgba(10,22,40,0.78)" }} />
        <div className="relative h-full flex flex-col justify-end p-16 text-white">
          <blockquote className="font-serif text-3xl font-medium leading-snug tracking-tight max-w-md">
            "We used to lose a full day every two weeks reconciling expiries against the
            principal contractor's gate list."
          </blockquote>
          <div className="mt-6 pt-6 border-t" style={{ borderColor: "rgba(255,255,255,0.2)" }}>
            <div className="font-semibold">Lerato M.</div>
            <div className="text-sm text-stone-300 mt-0.5">
              SHE Manager · 180-worker electrical subcontractor
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
