# SiteSafe

> Multi-tenant HSE compliance platform for South African subcontractors operating
> on power stations and mines. Tracks every worker medical, training certification,
> site induction, and company-level document — and tells you what's about to expire
> *before* a deployment to Eskom Kendal or Sasol Secunda gets blocked at the gate.

[![CI](https://img.shields.io/badge/CI-pending-lightgrey)](#)
[![POPIA](https://img.shields.io/badge/POPIA-aware-2563eb)](#security--popia)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

**Live demo:** _coming soon — see [Phase 2 of the checklist](CHECKLIST.md#phase-2--portfolio-polish-you-said-this-is-the-priority)_
**Demo credentials:** `demo@sitesafe.local` / `demo1234demo`

---

## The problem

A subbie SHE manager spends 30%+ of their week chasing expired documents in
spreadsheets, email threads, and physical binders. They still get caught out:
medicals expire mid-outage, BEE certificates lapse before tender deadlines,
and a single missing site induction blocks a 12-person deployment to Kriel.

The cost of one blocked deployment is millions of rand and a damaged client
relationship. The cost of one failed Eskom audit is the contract.

## The solution

A back-office web platform that:

1. **Triages on login.** First screen tells you what needs you, ranked by urgency
   (red → amber → yellow → blue), not how the company is doing.
2. **Alerts proactively.** Email + WhatsApp before things go red. Lead times
   tuned per document type — 60 days for BEE (verification audits take 4–8 weeks),
   30/14/7 days for medicals, 5/3/1 for short Eskom permits.
3. **Validates eligibility.** "Can I send these 12 workers to Kriel for the
   outage 5–18 May?" gets a per-worker green/amber/red verdict with reasons.
4. **Generates audit-ready PDFs.** One-click HSE File export with cover sheet,
   Section 37(2) mandatary agreement, per-worker docs, and watermark.

## What it isn't

This is **not** a gate access system, real-time site operations tool, or worker
self-service app. Eskom security has its own card and biometric systems — we
don't compete there. The user is the **safety officer behind a desk**, opening
the platform a few times a week.

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│   Browser (Safety Officer at desk)                               │
└─────────────────────────────┬────────────────────────────────────┘
                              │ HTTPS
                              ▼
                ┌─────────────────────────────┐
                │  Cloudflare (DNS, CDN,      │
                │  WAF, DDoS, rate limit)     │
                └──────────────┬──────────────┘
                               │
              ┌────────────────┴────────────────┐
              ▼                                  ▼
     ┌──────────────────────┐       ┌────────────────────────┐
     │ Next.js 14           │       │ Django 5 + DRF         │
     │ - SSR marketing       │◄─API─►│ - REST endpoints       │
     │ - SPA dashboard       │       │ - JWT auth + RBAC      │
     │ - TanStack Query      │       │ - Postgres RLS         │
     └──────────────────────┘       └───────────┬────────────┘
                                                │
                ┌───────────────────────────────┼───────────────────────┐
                ▼                               ▼                       ▼
        ┌──────────────────┐            ┌──────────────┐         ┌──────────────┐
        │ Postgres 16      │            │ Redis        │         │ S3           │
        │ Multi-AZ + RLS   │            │ cache + jobs │         │ docs + PDFs  │
        └──────────────────┘            └──────────────┘         └──────────────┘
                                                ▲
                                                │
                                     ┌──────────┴───────────┐
                                     │ Celery workers       │
                                     │ - nightly expiry scan │
                                     │ - PDF generation      │
                                     │ - notifications       │
                                     └──────────┬───────────┘
                                                │
                ┌───────────────────────────────┼───────────────────────┐
                ▼                               ▼                       ▼
        ┌──────────────┐                ┌──────────────┐         ┌──────────────┐
        │ Postmark     │                │ Clickatell   │         │ Paystack     │
        │ email        │                │ WhatsApp/SMS │         │ ZAR billing  │
        └──────────────┘                └──────────────┘         └──────────────┘
```

### Three architectural decisions worth reviewing

| Decision | Rationale |
|---|---|
| **Single Postgres + Row-Level Security**, not a DB-per-tenant | Simpler ops; RLS policies enforce tenant_id at the DB layer so even an app-code bug can't leak data across tenants. See [`apps/core/signals.py`](backend/apps/core/signals.py) and the isolation test that *tries* to leak and *must* fail in [`apps/tenants/tests/test_isolation.py`](backend/apps/tenants/tests/test_isolation.py). |
| **Modular monolith**, not microservices | Year-3 target is 50k workers / 100k req/day. A well-organised monolith handles 10× that. Optimisation budget goes into RLS correctness, query indexes, and triage UX — not service plumbing. |
| **AWS af-south-1 (Cape Town)** for prod | Medical data is "special personal information" under POPIA s26. SA hosting removes cross-border transfer compliance complexity. |

Full design doc: [`HSE_PLATFORM_BUILD_GUIDE_v2.md`](../HSE_PLATFORM_BUILD_GUIDE_v2.md).

---

## Tech stack

**Backend** Django 5 · DRF · SimpleJWT · Celery · WeasyPrint · Postgres 16 · Redis 7
**Frontend** Next.js 14 (App Router) · TypeScript · Tailwind · TanStack Query · React Hook Form + Zod
**Infra** Docker · AWS ECS Fargate (target) · S3 · Cloudflare · Hetzner Cape Town (bootstrap)
**Third-party** Postmark · Clickatell · Paystack · Sentry

Full list in [TECH_STACK.md](#) (see also [`docs/`](docs/)).

---

## Repository layout

```
sitesafe/
├── backend/                 Django + DRF API
│   ├── sitesafe/            settings, urls, celery
│   └── apps/
│       ├── core/            base model, RLS middleware
│       ├── tenants/         multi-tenancy
│       ├── accounts/        User, MFA, RBAC
│       ├── workers/         worker CRUD + bulk import
│       ├── documents/       worker + company docs, S3 presign
│       ├── sites/           sites, inductions, eligibility engine
│       ├── permits/         permits with auto-validation
│       ├── notifications/   triage compute, expiry scan
│       ├── reports/         HSE file PDF, forecasts
│       └── audit/           append-only log
├── frontend/                Next.js 14 dashboard
│   ├── app/(auth)/login/
│   ├── app/(dashboard)/triage/      Login-time triage (Flow 1)
│   ├── app/(dashboard)/workers/
│   ├── app/(dashboard)/sites/
│   ├── app/(dashboard)/permits/
│   └── app/(dashboard)/reports/
├── infra/                   Docker Compose, init SQL
├── API.md                   API surface map
├── SCHEMA.md                Database schema + indexes
└── CHECKLIST.md             What's done / what's next
```

---

## Run it locally

### Option A — full stack with Docker (mirrors prod)
Requires Docker Desktop.
```bash
cp infra/.env.example infra/.env
docker compose -f infra/docker-compose.yml up --build
docker compose exec backend python manage.py migrate
docker compose exec backend python manage.py seed_doc_types
docker compose exec backend python manage.py seed_demo
```

### Option B — no Docker (SQLite dev mode)
Requires Python 3.12 + Node 20.
```bash
# Backend
cd backend
python -m pip install -r requirements-dev.txt
set DJANGO_SETTINGS_MODULE=sitesafe.settings_dev   # or `export` on bash
python manage.py makemigrations tenants accounts workers documents sites permits notifications audit
python manage.py migrate
python manage.py seed_doc_types
python manage.py seed_demo
python manage.py runserver 8000

# Frontend (in another terminal)
cd frontend
npm install
npm run dev
```

Open **http://localhost:3000** and login with `demo@sitesafe.local` / `demo1234demo`.

---

## Killer flows to demo

| Flow | URL | Why it's interesting |
|---|---|---|
| **Login-time triage** | `/triage` | First screen tells you *what to do*, not how the company is doing. 4 buckets: red (already non-compliant), amber (due soon), yellow (pending approval), blue (recent activity). |
| **Deployment readiness** | `POST /api/sites/{id}/readiness/` | Pass `worker_ids` + a date range. Get back a per-worker green/amber/red verdict with reasons. Turns "let me get back to you" into "yes" or "yes after we fix X". |
| **HSE File PDF export** | Reports → Generate HSE File | Async WeasyPrint job assembles cover sheet, mandatary agreements, per-worker compliance, permits, and a timestamp watermark. |

---

## Security & POPIA

This is medical data. The build is designed for the SA regulatory environment:

- **Field-level encryption** for SA ID numbers and medical JSONB (django-cryptography wrapping bytes-at-rest, KMS-managed keys in prod).
- **Row-Level Security** as the last line of defence — every tenant-owned table has a Postgres policy that filters by `tenant_id = current_setting('app.current_tenant')`. The session variable is set per-request from the validated JWT, never from a header or body.
- **Append-only audit log** with a 7-year retention; in prod, `UPDATE` and `DELETE` are revoked at the DB level so a compromised app role can't tamper with history.
- **Multi-tenant isolation tests** that *try* to leak data across tenants and *must* fail (see [`apps/tenants/tests/test_isolation.py`](backend/apps/tenants/tests/test_isolation.py)). Wired as a CI gate.
- **AWS af-south-1 hosting** to keep medical data in SA — removes POPIA s72 cross-border transfer complexity.
- **Defense in depth**: Cloudflare WAF → ECS private subnets → RLS → field encryption → audit log. A breach requires multiple layers to fail simultaneously.

Full security model: [`HSE_PLATFORM_BUILD_GUIDE_v2.md` §12](../HSE_PLATFORM_BUILD_GUIDE_v2.md#12-security--popia-compliance).

---

## What's done vs. next

See [CHECKLIST.md](CHECKLIST.md) for the granular state. High level:

- ✅ Architecture, file structure, multi-tenant DB schema with RLS
- ✅ Django + DRF API for workers, documents, sites, permits, reports
- ✅ Triage compute, deployment readiness engine, HSE file PDF generator
- ✅ Next.js dashboard with auth guard, triage screen, workers, sites, permits, reports pages
- ✅ Local dev runs (SQLite + Docker paths both work)
- 🚧 Full UI for upload / readiness / permit forms — backend ready, UI pending
- 🚧 Real Postmark / Clickatell wiring (currently stubbed)
- ⬜ Production deploy + custom domain + HTTPS
- ⬜ External pen-test, MFA enforcement, lawyer-reviewed DPA

---

## License

MIT. See [LICENSE](LICENSE).

---

## About this build

Built solo as a portfolio project — informed by the real workflow of South African
SHE managers operating on Eskom and mining sites. The build guide
([`HSE_PLATFORM_BUILD_GUIDE_v2.md`](../HSE_PLATFORM_BUILD_GUIDE_v2.md)) is the
design doc that drove every architectural decision. Open to feedback, hiring
conversations, or design-partner subbies who want to pilot the real thing.
