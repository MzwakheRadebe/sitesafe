# SiteSafe — What it is, how it works, where it's going

This document has three audiences:

1. **[Part 1 — For everyone](#part-1--for-everyone)**: a plain-English explanation of what the platform does and why it exists.
2. **[Part 2 — For programmers](#part-2--for-programmers)**: the architecture, code, and design decisions, in detail.
3. **[Part 3 — Modularity & future development](#part-3--modularity--future-development)**: how the system grows and what's planned.

Each section can be read independently — pick the one that matches what you need.

---

## Part 1 — For everyone

### The problem in one paragraph

In South Africa, when a subcontracting company sends workers to a power station like Eskom Kendal or a mine like Sasol Secunda, every single worker on site needs a stack of paperwork that's still valid: medicals, training certificates, induction records, work permits. If one piece of paper is out of date, the worker is turned away at the gate. Today, the safety manager who keeps track of all this lives in spreadsheets and email threads and physical binders. They miss expiries, lose deployments, fail audits, and burn 30% of their week on it.

### The solution in one paragraph

SiteSafe is a website that holds every compliance document for every worker, automatically warns the safety manager before anything expires, and produces an audit-ready PDF on demand. When you log in, the first thing you see is a list of "what needs your attention right now" — sorted from urgent to informational — instead of a dashboard. It's the difference between a doctor's waiting room and a hospital noticeboard.

### Who actually uses it

| Person | What they do here | How often they log in |
|---|---|---|
| **Safety officer** at a subcontractor | Day-to-day: upload medicals, approve documents, raise permits, check expiry forecast | 2–4 times per week |
| **SHE manager / company admin** | Same as above, plus billing, settings, monthly reports | 1–2 times per week |
| **Site supervisor** | Raises a permit when the team needs to do hot work, confined space work, etc. | A few times per week, for minutes at a time |
| **Site rep** | Approves or rejects permits raised by supervisors | Same |
| **Eskom / mine SHE manager (Phase 2)** | Free, read-only oversight dashboard of subbies who granted them access | Occasionally, mostly during audits |

**Important boundary:** Eskom is not a paying customer. They never log in to do daily work. The product is internal to the subcontractor. Eskom only ever shows up after an incident or during a periodic audit, when the safety manager pulls up the worker's records and exports the HSE file PDF as proof.

### What the platform does, in plain words

**1. It remembers things so you don't have to.**
Every worker's medical, training certificate, and induction record lives in one place. When you upload a document, the system reads its expiry date and starts counting down.

**2. It tells you what's expiring before it hurts you.**
Thirty days before a medical expires, it emails the safety manager. Fourteen days before, it emails *and* WhatsApps. Seven days before, urgent. The day after expiry, the worker is automatically blocked from being on any new permit.

**3. It catches mistakes before the regulator does.**
When a supervisor tries to put a worker on a permit, the system runs a 50-millisecond background check: is this worker's medical still valid for the whole period? Site induction? Working-at-heights certificate if it's that kind of work? If anything is missing or expired, the permit is blocked with a list of reasons. The worker is not put in danger; the company is not exposed to liability; the regulator has nothing to find.

**4. It produces audit-ready files in 30 seconds.**
Six months later, when Eskom's safety manager calls to ask about a near-miss, the safety manager clicks one button and gets a PDF: every worker on the relevant permit, every supporting document, every approval timestamp, watermarked with who exported it and when. The audit defence that used to take a week now takes a coffee break.

### A typical Monday morning, walked through

It's 7:42 on a Monday. Sarah is the SHE manager at a 40-person subcontractor that does boiler maintenance for Eskom.

> **7:42 — She opens the laptop and goes to sitesafe.co.za.**
> Login screen. Auto-fill from her password manager.

> **7:43 — Triage screen loads.**
> 🔴 **2 needs attention** — J. Mokoena's working-at-heights expired Saturday; the company COIDA letter expired yesterday.
> 🟠 **4 due soon** — three medicals due in the next 30 days, BEE certificate in 23 days.
> 🟡 **3 pending approval** — documents Sarah's colleague uploaded on Friday.
> 🔵 **Recent activity** — informational.

> **7:45 — She clicks the J. Mokoena red row.**
> Lands on his worker page. Sees: Working at Heights — expired, status approved. Clicks the pencil icon. Updates the expiry to next year, saves. Toast appears: "Document updated — Updated expiry date."

> **7:48 — She clicks the COIDA red row.**
> Reminds her she submitted the renewal last week. Goes to the Department of Labour portal, gets the letter PDF, comes back, clicks "Add document" on the company section, uploads the new letter.

> **7:55 — She approves the 3 pending uploads.**
> One click each.

> **8:01 — Operations manager calls.**
> *"Can we send 12 boiler-makers to Kriel for the outage 5–18 May?"*
> Sarah opens Sites → Eskom Kriel → Check deployment readiness. Selects the 12 names, sets the date range, hits Check. Gets back: 9 green, 2 amber (medicals expire mid-deployment), 1 red (no Kriel induction).
> She replies: *"Yes — book the 9. The 2 ambers, I'll have done by Friday. The red one needs a Kriel induction first; can we slot that in?"*
> Total elapsed time: 90 seconds.

> **8:05 — Closes the laptop.**

That's the product. Twenty minutes a day, instead of two hours of binder-flipping.

### The business model

R29 to R49 per worker per month, depending on the size of the subcontractor. A 50-worker company pays R2,000–R2,500 per month. The cost is justified the moment the platform stops one deployment from being blocked at Eskom's gate — that's tens of thousands of rand in labour and equipment standing idle.

---

## Part 2 — For programmers

### The stack

| Layer | Tech | Why this, not the alternative |
|---|---|---|
| **Backend** | Django 5 + DRF | Fastest path to production for a small team. Admin, ORM, migrations, auth, file handling all bundled. Strong ecosystem (Celery, DRF, OTP). Boring is the right call for compliance software. |
| **Database** | PostgreSQL 16 | RLS for tenant isolation (defense in depth), JSONB for flexibility, full-text search built-in, mature. SQLite is used locally for dev only. |
| **Frontend** | Next.js 14 App Router + TypeScript + Tailwind | Largest talent pool, SSR for marketing pages, route groups for layout segmentation, BFF pattern available for HttpOnly-cookie auth in prod. |
| **State** | TanStack Query (server) + Zustand (client) | Server state has different semantics from client state — separating them avoids the Redux mega-store pattern. Zustand for things like the toast queue. |
| **Forms** | React Hook Form + Zod | Schema-first validation, inline errors, no re-render storms. |
| **Background jobs** | Celery + Redis | Standard Django pairing. Beat scheduler for the nightly expiry scan; workers for PDF generation and notification dispatch. |
| **PDF generation** | WeasyPrint | Beautiful paginated HTML→PDF. Better output than ReportLab for document-style files like the HSE export. |
| **File storage** | S3 (af-south-1) | 11-nines durability, KMS server-side encryption, presigned URLs so application servers never touch file bytes. |
| **Auth** | JWT (SimpleJWT) | Stateless app servers, easy horizontal scaling. Will move to HttpOnly cookies via Next.js BFF when going to prod. |
| **Hosting (portfolio)** | Hetzner Cape Town VM | SA-hosted (POPIA), ~R100/mo, runs everything in Docker Compose. |
| **Hosting (paid customers)** | AWS af-south-1 — RDS Multi-AZ + ECS Fargate + S3 + KMS | Same Dockerfiles redeploy with no rewrite. |

### High-level architecture

```
┌────────────────────────────────────────────────────────────────┐
│ Browser                                                          │
│   Next.js App Router pages → fetch() → JWT Authorization header │
└──────────────────────────┬───────────────────────────────────────┘
                           │ HTTPS
                ┌──────────▼──────────┐
                │  Cloudflare         │  TLS, WAF, DDoS, rate limit
                └──────────┬──────────┘
                           │
       ┌───────────────────┼───────────────────┐
       ▼                                       ▼
  ┌─────────────┐                       ┌──────────────┐
  │ Next.js     │                       │ Django + DRF │
  │ ECS Fargate │ ◄────── REST  ──────► │ ECS Fargate  │
  │             │                       │              │
  │ - SSR       │                       │ - JWT        │
  │ - SPA       │                       │ - RBAC + RLS │
  │ - BFF       │                       │ - Business   │
  └─────────────┘                       │   logic      │
                                        └──────┬───────┘
                                               │
              ┌────────────────────────────────┼─────────────────────────────┐
              ▼                                ▼                             ▼
       ┌──────────────┐                ┌──────────────┐              ┌─────────────┐
       │ RDS Postgres │                │ ElastiCache  │              │ S3          │
       │ Multi-AZ     │                │ Redis        │              │ - documents │
       │ + RLS        │                │ - cache      │              │ - photos    │
       │ + PITR       │                │ - Celery     │              │ - PDFs      │
       └──────────────┘                │ - sessions   │              │ - versioned │
                                       └──────┬───────┘              └─────────────┘
                                              │
                                       ┌──────▼───────┐
                                       │ Celery       │
                                       │ workers      │ — nightly expiry scan,
                                       │ + beat       │   PDF generation,
                                       └──────────────┘   notification dispatch
```

### Folder layout — the why behind the where

```
sitesafe/
├── backend/                    Django project (gunicorn-served in prod)
│   ├── sitesafe/               settings, urls, celery
│   └── apps/
│       ├── core/               base TenantOwned model, RLS middleware, exceptions
│       ├── tenants/            Tenant model, /api/tenants/me/
│       ├── accounts/           User, RBAC, /api/auth/*
│       ├── workers/            Worker CRUD + bulk import + /api/workers/{id}/full/
│       ├── documents/          DocumentType + WorkerDocument + CompanyDocument
│       ├── sites/              Site, SiteAssignment, SiteInduction, eligibility engine
│       ├── permits/            Permit + approve/reject + eligibility validation hook
│       ├── notifications/      Triage compute, NotificationRule, dispatch tasks
│       ├── reports/            HSE file PDF (WeasyPrint), expiry forecast
│       └── audit/              Append-only audit log, audit context middleware
│
├── frontend/                   Next.js 14 App Router
│   ├── app/(auth)/login/       Public auth pages
│   ├── app/(dashboard)/        Auth-gated pages (layout enforces guard)
│   │   ├── triage/             First screen on login (Flow 1)
│   │   ├── workers/            List + [id]/ detail with documents/inductions/permits
│   │   ├── sites/              List + [id]/ detail + [id]/readiness/ engine UI
│   │   ├── permits/            List + [id]/ detail with approve/reject
│   │   ├── reports/            Expiry forecast + HSE file export trigger
│   │   └── settings/
│   ├── components/             Reusable UI (Button, Card, Input, Toaster, ConfirmDialog)
│   └── lib/                    api wrapper, auth hook, query keys, toast store
│
├── infra/
│   ├── docker-compose.yml          Local dev stack
│   ├── docker-compose.prod.yml     [TBD] Production stack with Caddy + Let's Encrypt
│   └── postgres/init.sql           DB extensions + RLS bootstrap
│
├── HSE_PLATFORM_BUILD_GUIDE_v2.md  The product/business spec
├── CHECKLIST.md                    Phase-by-phase task tracker
└── PROJECT.md                      This file
```

**The pattern repeats:** every Django app has the same shape — `models.py`, `serializers.py`, `views.py`, `urls.py`, `admin.py`, `apps.py`. To add a new feature like incident reporting, you create `apps/incidents/` with the same five files and register it once in `settings.py` and `sitesafe/urls.py`. **No other code changes.**

### Critical design decisions and why

#### 1. Multi-tenancy via Postgres Row-Level Security

Every business table has a `tenant_id` column. Postgres RLS policies enforce `tenant_id::text = current_setting('app.current_tenant')` on every query. The application sets that session variable per request from the validated JWT, never from a request body or header.

```python
# apps/core/middleware.py
class TenantContextMiddleware:
    def process_request(self, request):
        if connection.vendor != "postgresql":
            return
        tenant_id = request.user.tenant_id if request.user.is_authenticated else ""
        with connection.cursor() as cur:
            cur.execute("SELECT set_config('app.current_tenant', %s, false)", [str(tenant_id)])
```

**Why this matters:** if a junior dev later writes `Worker.objects.all()` in a view without filtering, RLS still blocks cross-tenant reads. The database is the last line of defence — a bug in the view layer can't leak data. Tests in `apps/tenants/tests/test_isolation.py` deliberately try to leak and **must** fail.

#### 2. The three-scope rule (data model)

Every piece of data belongs to exactly one of three scopes:

- **Worker-scoped** — travels with the worker (medicals, training certs, ID).
- **Company-scoped** — applies to the whole tenant (BEE, COIDA, public liability).
- **Worker × Site-scoped** — only valid for that worker at that site (Kendal induction is not Matla induction).

Reflected in the schema:
```
WorkerDocument:    tenant_id, worker_id, document_type_id   ← worker-scoped
CompanyDocument:   tenant_id, document_type_id              ← company-scoped
SiteInduction:     tenant_id, worker_id, site_id            ← worker × site
```

Get this wrong at the database level and refactoring later is brutal. Get it right once and adding new doc types is a config change in `DocumentType` — no schema migration.

#### 3. The DocumentType catalogue is data, not code

```python
# Adding a new doc type at runtime — no deploy needed:
DocumentType.objects.create(
    code="welder_qualification",
    name="Welder Qualification (IIW)",
    scope="worker",
    default_validity_months=24,
    default_lead_days=[60, 30, 14, 7],
    is_legally_required=False,
)
```

The expiry scan, the eligibility engine, the triage compute — none of them know about specific doc types. They iterate over whatever is in the catalogue and apply each row's lead-days array. **A subbie can add a customer-specific doc type from the admin UI without us shipping code.**

#### 4. Stateless app servers + JWT

Sessions live in Redis or signed cookies, never in app memory. This means you can run 1, 5, or 50 Django containers behind a load balancer with no code changes. Combined with Celery for slow work, the bottleneck shifts to the database — which we protect with PgBouncer connection pooling, indexes on every `(tenant_id, status)` and `(tenant_id, expiry_date)` combination, pagination everywhere, and read replicas at scale.

#### 5. File storage by reference, not by blob

The DB stores `file_url` (an S3 object reference like `s3://bucket/tenants/{id}/2026/05/medical.pdf`) plus `file_hash` (sha256). The actual PDF lives in S3. Browsers upload directly to S3 via presigned URLs — application servers never touch the bytes. Downloads go through a fresh presigned URL valid for 5 minutes.

**Why:** at scale (50k workers × 10 docs each = 500k files ≈ 1 TB), storing blobs in Postgres makes backups impossible and queries slow. S3 has 11-nines durability, KMS encryption at rest, lifecycle rules to transition to Glacier after 2 years. The DB stays small and fast.

#### 6. Background jobs for anything slow

The HTTP request handler should never block on:
- HSE file PDF generation (5–60 seconds)
- Bulk CSV imports
- Notification dispatch
- Webhook delivery (Phase 2)

These get queued to Celery. The user gets an immediate response with a task ID and an email/notification when the work is done. The web tier stays snappy.

#### 7. The eligibility engine is the killer logic

Lives in `apps/sites/eligibility.py`. Given a worker, a site, and a date window, returns one of three verdicts:

- **🟢 green** — all required docs valid for the whole window
- **🟠 amber** — valid now, but something expires mid-window
- **🔴 red** — missing or expired required doc, or no site induction

Required doc set is a function of the worker's `job_title` (boilermaker → medical + heights + hot work + fire watcher). Implemented as a single pass over prefetched data — no N+1.

```python
# Skeleton of the algorithm:
def check(workers, site, start, end):
    inductions  = {si.worker_id: si for si in SiteInduction.objects.filter(site=site, worker_id__in=ids)}
    docs        = {...prefetched WorkerDocuments grouped by worker_id...}
    verdicts = []
    for w in workers:
        v = WorkerVerdict(decision="green", reasons=[])
        if no induction or expires before end:                v.decision = "red"
        for code in REQUIRED_BY_JOB_TITLE[w.job_title]:
            if doc missing or expired:                         v.decision = "red"
            elif doc expires mid-window:                       v.decision = "amber" or keep red
        verdicts.append(v)
    return verdicts
```

This same engine is invoked twice:
1. From the **deployment readiness UI** (officer wants to know "can we send these 12 to Kriel?")
2. From **permit creation** (POST /api/permits/ blocks a permit where workers fail eligibility)

One algorithm, two product surfaces. Adding a third (e.g., a webhook for Eskom's portal asking "is worker X cleared for site Y today?") is a one-line view, not a duplicate implementation.

#### 8. The triage compute

Lives in `apps/notifications/triage.py`. Single endpoint `GET /api/triage/` that returns four buckets:

- **🔴 red** — already non-compliant (expired docs/inductions, expired company docs)
- **🟠 amber** — expires within configured lead times (default 30 days for docs, 7 days for permits)
- **🟡 yellow** — pending approval (waiting on the user's action)
- **🔵 blue** — recent activity (informational)

Recomputed on every request — no caching. The query budget is small enough (handful of indexed lookups per tenant) that caching adds complexity without measurable gain.

This endpoint is what makes the product feel like an *inbox* rather than a dashboard. The single most important UX decision in the entire app.

### Request lifecycle — one full round-trip

A user clicks "Approve" on a permit. Step by step:

```
1. Browser   →  POST /api/permits/{id}/approve/        (Authorization: Bearer <jwt>)
2. Cloudflare→  TLS terminate → forward to ALB
3. ALB       →  forward to Django container
4. Django middleware:
     a. SecurityMiddleware (HSTS, content-type sniffing)
     b. SessionMiddleware
     c. CsrfMiddleware (skipped for JWT-auth APIs)
     d. AuthenticationMiddleware (DRF JWT auth resolves user from token)
     e. TenantContextMiddleware → SET app.current_tenant on the DB session
     f. AuditContextMiddleware → stash user/IP in thread-local
5. URL routing:  /api/permits/<id>/approve/ → PermitViewSet.approve action
6. Permission:   CanApprovePermits — checks user.roles ∋ {company_admin, safety_officer, site_rep}
7. View body:
     permit = self.get_object()              ← RLS enforces tenant
     permit.status = APPROVED
     permit.approved_by = request.user
     permit.approved_at = now()
     permit.save(update_fields=[...])
     audit.record(action="permit_approved", entity=permit, before=..., after=...)
8. Serializer  →  JSON response
9. Browser receives 200 → TanStack Query invalidates ["permit", id] and ["permits"]
                       → refetches both → screen updates → toast "Permit approved"
```

End-to-end: ~50 ms in dev, comfortably under 200 ms in prod with the WAN hop.

### The frontend mental model

The dashboard is **5 nav items** (per build guide §11 — never more). Every page follows the same pattern:

```
useRequireAuth()                            ← the layout-level guard redirects to /login if no token
const { data } = useQuery(...)              ← server state with refetch-on-focus
if (isLoading || !data) return <Loading/>   ← guard against undefined access
const mutation = useMutation(...)           ← writes invalidate the relevant queries on success
return <Card>...</Card>                     ← shadcn-style primitives
```

The `api()` wrapper in `lib/api.ts` is the single point that:
- Adds the JWT bearer header
- Auto-redirects to /login on 401 (token expired)
- Wraps the response in a typed error envelope

Forms use React Hook Form + Zod for validation; mutations show toast confirmations on success/failure via the Zustand-backed `lib/toast-store.ts`. Modals use a custom `<ConfirmDialog>` for destructive actions instead of the browser's `window.confirm()`.

### Critical files to read first if you're new

| File | Why read it first |
|---|---|
| `backend/apps/core/models.py` | The `TenantOwned` base class everyone inherits from |
| `backend/apps/core/middleware.py` | Where `app.current_tenant` is pinned per request |
| `backend/apps/core/signals.py` | Where RLS policies are auto-applied after migrations |
| `backend/apps/sites/eligibility.py` | The killer algorithm |
| `backend/apps/notifications/triage.py` | The killer screen, server-side |
| `frontend/lib/api.ts` | Every request goes through here |
| `frontend/app/(dashboard)/layout.tsx` | Auth guard + nav + toast outlet |
| `frontend/app/(dashboard)/triage/page.tsx` | The killer screen, client-side |
| `frontend/app/(dashboard)/sites/[id]/readiness/page.tsx` | The killer feature, client-side |

---

## Part 3 — Modularity & future development

### How modular is the codebase, really?

**Backend:** very. Every feature is a self-contained Django app with its own `models.py`, `serializers.py`, `views.py`, `urls.py`. Cross-app references are explicit and few — usually `ForeignKey("workers.Worker")` or an import inside a function body to avoid circular imports.

The contract between apps is the ORM model + the URL prefix. To add a feature, you don't touch the existing apps.

**Frontend:** also modular. Each route lives in its own `app/(dashboard)/<feature>/page.tsx` file. Reusable UI is in `components/ui/`. Cross-route components (like the permit raise modal) sit in `components/<feature>/`. Adding a new page is one file in one folder; no router changes, no central registry.

### How to add a new feature — example: incident reporting

You decide subbies need to log near-misses and incidents. Here's the actual change set:

**Backend (1 new app, 0 changes to existing apps)**

```
backend/apps/incidents/
    __init__.py
    apps.py
    models.py        Incident model (tenant-owned, FK to Worker, FK to Site)
    serializers.py
    views.py         IncidentViewSet (DRF ModelViewSet)
    urls.py
    admin.py
    migrations/      auto-generated
```

Then register the app in two places:

```python
# backend/sitesafe/settings.py
INSTALLED_APPS = [..., "apps.incidents"]

# backend/sitesafe/urls.py
api_v1 = [
    ...,
    path("incidents/", include("apps.incidents.urls")),
]
```

That's it. RLS auto-applies via the `post_migrate` signal in `apps/core/signals.py`. JWT auth, audit log, throttling, exception handling — all inherited from the project-level config.

**Frontend (2 new files, 1 navigation entry)**

```
frontend/app/(dashboard)/incidents/page.tsx     List page
frontend/app/(dashboard)/incidents/[id]/page.tsx Detail page
```

Add one entry to the nav array in `components/nav.tsx` (or open a "More" dropdown if the 5-tab limit is hit). Done.

**No changes to:**
- The auth system
- Multi-tenancy
- The eligibility engine
- The triage compute (unless you want incidents to show up there — one query addition, no architecture change)
- Any other app

This isn't a coincidence — it's deliberate. The pattern is enforced by the file structure and the base class hierarchy. New developers slot in productively in days, not weeks.

### What would force a redesign

The architecture handles ~500 tenants and ~50,000 workers comfortably (build guide §10). Things that would force re-thinking:

| Trigger | Change required |
|---|---|
| **>500k workers globally** | Read replicas, possibly tenant sharding by region. RLS still works. |
| **Real-time collaboration** (live cursor on a permit form) | WebSockets via Django Channels — net-new layer, doesn't break the rest. |
| **Mobile native app** | React Native with the existing API — no backend change. |
| **Per-tenant custom fields** on Worker | JSONB column already in place; UI editor needs building. |
| **Sub-document data extraction** (OCR the medical PDF, find the expiry date) | New Celery task; existing model fields just get auto-populated. |
| **Multi-region (e.g. Botswana subbies)** | Tenant gets a `region` field; data still lives in af-south-1 or the closest legally-permitted region. |

### The Phase 2 roadmap (post first paying customer)

These are scoped for months 5–10. Each fits the existing architecture without surgery.

| Feature | Where it lives | Effort |
|---|---|---|
| **Training matrix** — auto-required-by-job-title editor | `apps/documents/` (new admin form) | 2–3 days |
| **OCR auto-extraction of expiry dates** | New Celery task in `apps/documents/tasks.py`, fires on upload, fills in `expiry_date` | 1 week (with Tesseract / AWS Textract) |
| **Worker portability** between companies (with consent) | New endpoint + consent flow; doesn't change existing models | 1 week |
| **Custom report builder** | New `apps/reports/` subroutes | 2 weeks |
| **Public REST API** (versioned) | Already DRF — add API key auth + rate limit per key | 1 week |
| **Webhooks for principal contractors** | New `apps/webhooks/` app with retries via Celery | 1 week |
| **WhatsApp Business chatbot** | Webhook endpoint + state machine; no DB schema change | 1–2 weeks |
| **Drug & alcohol test records** | Just another `DocumentType` row + a small UI tweak | 1 day |
| **PPE issue register** | New `apps/ppe/` app (similar shape to documents) | 1 week |
| **Vehicle compliance** (license, roadworthy, PDP) | New `apps/vehicles/` app | 1 week |
| **Multi-language UI** (Zulu, Xhosa, Sotho, Afrikaans) | Next.js `next-intl` integration; backend already returns strings, not codes | 2 weeks |

### The Phase 3 roadmap (year 2+)

Bigger lifts. These are *real* features, not polish.

- **Incident & near-miss reporting** — full investigation workflow, 5-why, corrective action tracking. New app.
- **Daily SLAM / Take 5** — toolbox-talk capture from a worker's phone. Field-realtime; only build if customers demand it.
- **Tool & equipment register** with QR-tagged inspections. New app + a small mobile scan flow.
- **Diesel & fuel reconciliation** — different domain entirely; only do this if it's a customer's biggest pain.
- **Native mobile apps** — React Native if PWA proves insufficient.
- **AI-assisted document validation** — does this medical look authentic? Does the doctor's name match the registry? — separate ML service called from a Celery task; doesn't pollute the main app.
- **SADC regional expansion** — Botswana, Zambia, Zimbabwe, Mozambique. Mostly a business problem (legal entities, payment, language); the code already supports multiple tenants in multiple regions.

### Things deliberately *not* on the roadmap

For clarity, the platform is **not** going to become:

- **A gate-access system.** Eskom security has its own card and biometric infrastructure. We don't compete there.
- **A real-time site-operations platform.** Officers use this from a desk a few times a week. The product is back-office, not field-realtime.
- **A worker-self-service app for daily check-ins.** Phase 2 has worker portal *read-only* features (check own status), but not daily SLAM unless customer demand forces it.
- **A general HR system.** Payroll, leave, performance reviews are out of scope. We do compliance, period.

Saying no to these is what keeps the product sharp.

### Where the architecture earns its keep

The bet I'm making with this codebase is that boring, modular, defense-in-depth wins over clever. Every decision — Postgres RLS, three-scope data model, DocumentType as data not code, Celery for slow work, S3 by reference, JWT + RBAC, tenant-isolation tests in CI — is the *boring* answer. None of it is a research project. All of it adds up to a system where:

- A junior dev can ship a new feature in a week without breaking anything
- A pen-tester can't trick the app into leaking another tenant's data even if a controller has a bug
- A customer can't lose their data because of a bad backup
- An auditor can pull a defensible PDF in 30 seconds, six months after the fact
- The migration from one VM in Cape Town to AWS af-south-1 is `pg_dump` + env-var changes, not a rewrite

That's the whole game. The product solves a real problem; the code solves it in a way that survives the next ten features.

---

**Last updated:** May 2026.
**Living document.** When the architecture shifts (e.g. when we move to HttpOnly cookies for auth), update this file in the same PR.
