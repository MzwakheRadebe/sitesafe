# SiteSafe — Project Checklist

Status legend: ✅ done · 🚧 partly done · ⬜ not started.

Update via: "tick item N.M as complete" → I'll edit this file.

---

## Phase 0 — Foundation (current state)

### 0.1 Architecture & docs
- ✅ Build guide v2 reviewed and pinned ([HSE_PLATFORM_BUILD_GUIDE_v2.md](../HSE_PLATFORM_BUILD_GUIDE_v2.md))
- ✅ Architecture documented (README, API.md, SCHEMA.md)
- ✅ File-structure scaffolded (backend modular Django + Next.js frontend)
- ⬜ Architecture diagram exported as PNG and pinned in README

### 0.2 Backend foundation (Django + DRF)
- ✅ Django project + 10 apps (core, tenants, accounts, workers, documents, sites, permits, notifications, reports, audit)
- ✅ Postgres models with proper indexes
- ✅ Multi-tenant base model (`TenantOwned`)
- ✅ Row-Level Security signal (Postgres-only; no-ops on SQLite for dev)
- ✅ JWT auth (SimpleJWT)
- ✅ Permission classes for RBAC (Safety Officer, Company Admin, Site Rep, Supervisor)
- ✅ DRF exception handler with friendly errors
- ✅ Audit log model (append-only)
- ✅ Tenant-isolation pytest

### 0.3 Frontend foundation (Next.js + Tailwind)
- ✅ Next.js 14 App Router + TypeScript + Tailwind
- ✅ TanStack Query with refetch-on-focus
- ✅ Auth guard hook + 401 redirect
- ✅ Five-tab nav (per guide §11)
- ✅ shadcn-style Button + Card primitives

### 0.4 Local dev setup
- ✅ Docker Compose for Postgres + Redis + Django + Celery + Next.js
- ✅ SQLite-only fallback for dev without Docker (`settings_dev.py`)
- ✅ Demo seed command (`seed_demo`) — Acme tenant + 6 workers + sites + permits + expiring docs
- ✅ Frontend + backend running locally on :3000 and :8000
- ✅ Demo login working: `demo@sitesafe.local` / `demo1234demo`

---

## Phase 1 — MVP feature completion

These are scaffolded but need their UI / final wiring.

### 1.1 Worker management 🚧
- ✅ List page with live search
- ✅ Worker detail page — header, stats, documents (with edit + delete), inductions, assignments, permits
- ✅ "Add Worker" form (modal, with toast confirmation, redirects to detail page)
- ✅ Bulk CSV import UI (template download + drag-drop)
- ⬜ Soft-delete + 30-day restore

### 1.2 Document management 🚧
- ✅ DocumentType catalogue seeded with 14 SA-relevant types
- ✅ Upload endpoint with S3 presigned URL
- ✅ Approve / reject endpoints
- ✅ Document add/edit/delete UI on worker detail (modal-based; S3 drag-drop deferred to deploy)
- ✅ Approval queue view (filtered to status=pending_review, with approve/reject inline)
- ⬜ Field-level encryption for ID numbers (re-add `django-cryptography` in prod)

### 1.3 Sites & inductions 🚧
- ✅ Site CRUD endpoints
- ✅ Site induction model
- ✅ Site detail page with worker roster, inductions, permits
- ✅ "Schedule induction" flow (modal with worker search + auto-calculated expiry)

### 1.4 Deployment readiness (Flow 3 — the killer feature) ✅
- ✅ Eligibility engine (`apps/sites/eligibility.py`)
- ✅ POST `/api/sites/{id}/readiness/` endpoint
- ✅ UI page: select workers + date range, render green/amber/red verdicts with reasons

### 1.5 Permits ✅
- ✅ Permit model + list page
- ✅ Eligibility validation on POST (returns 409 with reasons if blocked)
- ✅ "Raise Permit" form (with worker selector + 409 handling UI)
- ✅ Approve / reject UI (confirm dialog + toast)
- ✅ Permit detail page

### 1.6 Triage screen
- ✅ Bucketed compute (red / amber / yellow / blue)
- ✅ Live data from real DB
- ✅ Deep links into items
- ✅ "Snooze" action (7/14/30 days, suppressed from triage until expiry)
- ⬜ Per-bucket pagination when items > 20

### 1.7 Notifications
- ✅ Nightly Celery beat scan task
- ✅ Dedup ledger (NotificationEvent unique constraint)
- ⬜ Real Postmark integration (currently logs only)
- ⬜ Real Clickatell WhatsApp integration
- ⬜ User notification-preference UI in Settings
- ✅ Notification-rule editor (per-tenant lead-time + channel overrides in /settings)

### 1.8 Reports
- ✅ Expiry forecast endpoint + UI
- ✅ HSE file PDF generation task (WeasyPrint)
- ⬜ HSE file → S3 upload + email link
- ✅ Worker compliance certificate (single-worker PDF, falls back to printable HTML in dev)
- ⬜ Audit log export

### 1.9 Auth hardening (production prerequisites)
- ✅ JWT access + refresh
- ⬜ TOTP MFA enrolment flow
- ⬜ MFA mandatory for Company Admin (enforce server-side)
- ✅ django-axes lockout (5 attempts → 15 min cooloff, JSON 403 with friendly message)
- ✅ Argon2 password hashing (argon2-cffi in requirements; first hasher in `PASSWORD_HASHERS`)
- ⬜ HaveIBeenPwned breach check on signup
- ⬜ Login email notifications on new device

### 1.10 Audit log ✅
- ✅ Model + middleware + `record()` helper
- ✅ Wired via Django signals (post_save / post_delete) on 7 tracked models
- ✅ Audit log viewer page (filter by entity, action, date range, with collapsible JSON payloads)

---

## Phase 2 — Portfolio polish (you said this is the priority)

### 2.1 Public-facing presentation
- ⬜ Domain registered (`.co.za` or `.com`)
- ⬜ Cloudflare DNS + free SSL configured
- ✅ README rewritten for hiring managers (problem → solution → architecture → demo link)
- ⬜ Screenshots of each major screen embedded in README
- ⬜ Architecture diagram (PNG/SVG) committed
- ⬜ Demo video (60–90 second screen recording) linked from README
- ⬜ "Why this exists" page on the marketing site explaining the SA HSE compliance problem

### 2.2 Production deploy (cheapest path)
- ⬜ Hetzner Cape Town VM provisioned (or Oracle Cloud Free Tier in Johannesburg)
- ⬜ `docker-compose.prod.yml` written (Nginx + Let's Encrypt + all services)
- ⬜ First deploy succeeds, accessible over HTTPS
- ⬜ Postgres backup cronjob (nightly to off-VM destination)
- ⬜ Sentry error tracking configured (free tier)
- ⬜ Healthchecks.io ping for the nightly Celery scan
- ⬜ Demo seed data on the live site (read-only viewer creds for recruiters)

### 2.3 Code quality signals (visible from outside)
- ⬜ GitHub Actions CI: pytest + lint + type-check passing
- ⬜ Tenant-isolation test wired into CI as a required check
- ⬜ pre-commit hooks (ruff, eslint, gitleaks)
- ⬜ Renovate or Dependabot enabled
- ⬜ Public LICENSE chosen
- ⬜ Issue templates + a basic CONTRIBUTING.md

---

## Phase 3 — First-paying-customer prerequisites

You only need these *before* the first paid signup, not for the portfolio.

### 3.1 Compliance & legal
- ⬜ Information Officer registered with the SA Information Regulator
- ⬜ Privacy Policy drafted by a lawyer
- ⬜ Terms of Service drafted by a lawyer
- ⬜ Data Processing Agreement template drafted by a lawyer
- ⬜ POPIA records-of-processing register populated
- ⬜ Breach response runbook (72-hour notification process)

### 3.2 Security
- ⬜ External penetration test commissioned (R25–60k budget)
- ⬜ All critical/high pen-test findings fixed
- ⬜ OWASP ASVS Level 2 self-assessment passed
- ⬜ Cyber liability insurance quote obtained
- ⬜ Backup-restore drill performed and timed
- ⬜ Production secrets in AWS Secrets Manager (not env files)

### 3.3 Move to AWS af-south-1
- ⬜ AWS account opened, MFA on root
- ⬜ ECS Fargate task definitions written
- ⬜ RDS Postgres (Multi-AZ) provisioned, RLS verified
- ⬜ S3 bucket (af-south-1) with KMS, versioning, lifecycle rules
- ⬜ Cloudflare in front of ALB
- ⬜ DNS cutover with rollback plan

### 3.4 Billing & operations
- ⬜ Paystack account approved + integration tested
- ⬜ Pricing page live (R49/R39/R29 tiers per guide §1)
- ⬜ Trial flow (14 days, no credit card) wired
- ⬜ Customer support email + response SLA documented
- ⬜ Status page (status.sitesafe.co.za)

---

## Phase 4 — Growth (post-launch, optional)

Not for the portfolio. Move to Phase 2 of the build guide.

- ⬜ Training matrix with auto-required-by-job-title
- ⬜ OCR auto-extraction of expiry dates
- ⬜ Worker portability between companies (with consent)
- ⬜ Custom report builder
- ⬜ Public REST API + webhooks
- ⬜ WhatsApp chatbot (workers reply to check own status)
- ⬜ PPE issue register
- ⬜ Vehicle compliance tracking
- ⬜ Multi-language UI (Zulu, Xhosa, Sotho, Afrikaans)

---

## Suggested order for you, given the goal is "portfolio-ready ASAP"

1. **2.1 README rewrite + screenshots** — fast, immediately shareable
2. **1.4 Deployment readiness UI** — most impressive flow to demo, mostly built
3. **1.1 Worker detail page** — completes the click-through story
4. **2.2 Production deploy on Hetzner** — turns it from "code on my laptop" into "live product"
5. **2.1 Domain + Cloudflare + HTTPS** — `https://sitesafe.co.za` is the killer detail
6. **2.3 GitHub Actions CI** — green checkmarks on the public repo
7. Polish Phase 1 items as time allows
