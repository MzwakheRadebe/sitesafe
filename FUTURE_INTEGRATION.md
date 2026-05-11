# Future Integration — Demo → Production

> **Read this first.** This is the document Mzwakhe wrote for himself so that
> in six months, when a real Eskom subbie says "I'd like to use SiteSafe for
> my actual company," he doesn't have to remember every shortcut he took
> during the demo build. Every section explains **what is fake right now**,
> **why it's fake**, **what to swap it for**, and **how the new piece fits in**.
>
> Caveman rule: short paragraphs, plain English, real file paths, real
> commands. If a future-me has to Google something, this doc failed.

---

## 1. The big picture — what changes between demo and prod

Right now the whole thing runs on one laptop. SQLite for the database, no
Redis, no real email, no S3, no domain. That is fine for showing a recruiter
"look at this thing I built" but it is **not** something a paying customer can
log into.

Going to production means swapping out **eight** things, in this order of
importance:

| # | Demo today                     | Production                                | Cost / month |
|---|--------------------------------|-------------------------------------------|--------------|
| 1 | SQLite file (`db.sqlite3`)     | Postgres on Hetzner Cape Town VM          | ~R130        |
| 2 | Code on laptop                 | Docker Compose on the same Hetzner VM     | ~R200 (VM)   |
| 3 | `localhost:3000`               | `https://sitesafe.co.za` via Cloudflare   | R150 (domain)|
| 4 | Demo seed users                | Real Company Admin signs up themselves    | R0           |
| 5 | "Admin tells you the password" | Email invite link → user sets own password | ~R200 (Postmark) |
| 6 | Hard-coded demo data           | Real customer adds workers via UI / CSV   | R0           |
| 7 | Files saved as `s3://demo/...` | Real S3 bucket in `af-south-1`            | < R50        |
| 8 | Celery tasks run inline        | Real Celery worker + Redis broker         | ~R50         |

**Total prod running cost for first customer: ~R700 / month.** That covers
about 50 workers comfortably. Charge ~R49/worker/month → first customer
already breaks even.

---

## 2. Authentication — the most important difference

### How it works in the demo (today)

When you open `http://localhost:3000`, you land on a marketing homepage. Click
**Sign in** and you get a dropdown of fake accounts:

```
demo@sitesafe.local       (super-admin)
admin@sitesafe.local      (Company Admin)
officer@sitesafe.local    (Safety Officer)
manager@sitesafe.local    (Site Manager)
rep@sitesafe.local        (Site Rep)
supervisor@sitesafe.local (Supervisor)
```

All of them share the same password (`demo1234demo`). The dropdown is a
shortcut — pick a role and the form auto-fills.

**Why this is fine for demo:** a recruiter or anyone testing the website can
flip between roles in two clicks and see how the access rules differ. They
don't need to create accounts.

**Why this is wrong for prod:**

1. The accounts are seeded automatically by `python manage.py seed_demo`. In
   prod that command never runs.
2. The same password for everyone defeats the whole point of having
   different roles.
3. The "Demo accounts" panel on the login page leaks the seed data —
   anyone visiting the page can see all the test logins.

### How it must work in production

#### Step 1 — A real company finds the website

Someone at a subcontractor (e.g. **Mokoena Industrial Pty Ltd**) hears about
SiteSafe. They go to `https://sitesafe.co.za`. They click **Sign up** (a page
that doesn't exist yet — see TODO at the bottom).

#### Step 2 — They create a tenant

The signup form asks for:

- Company name → "Mokoena Industrial Pty Ltd"
- Their full name → "Sipho Mokoena"
- Their work email → "sipho@mokoena-industrial.co.za"
- A strong password (at least 12 characters)

When they hit submit, the backend (`apps/accounts/views.py:register`) creates
**two records** in one shot:

1. A new `Tenant` named "Mokoena Industrial Pty Ltd"
2. A new `User` with role `company_admin`, linked to that tenant

Both get a JWT pair returned and the user is logged in. They land on the
triage page. **The page is empty** — no workers, no sites, no documents.
That's correct.

This endpoint already exists. What's missing is the **frontend signup page**.
Build it as `frontend/app/(auth)/signup/page.tsx` — it's basically a copy of
the login page but with three extra fields (company name, full name, password
confirmation).

#### Step 3 — Inviting their teammates

The Company Admin clicks the **Team** tab. They see only themselves listed.
They click **Invite teammate** and fill in:

- Name → "Lerato Khumalo"
- Email → "lerato@mokoena-industrial.co.za"
- Roles → Safety Officer, Site Manager (multi-select)

**Right now (demo):** the form asks for an initial password. The Company
Admin generates one, sends it to Lerato over WhatsApp, and Lerato logs in
with it.

**Production version:** drop the password field entirely. Instead:

1. Backend creates the User with a **random unguessable password** they
   never see (`secrets.token_urlsafe(32)`).
2. Backend creates an `Invite` row holding a one-time UUID token, the user
   ID, and an expiry (e.g. 48 hours).
3. Backend sends Lerato an email with a link like:
   `https://sitesafe.co.za/accept-invite/{token}`
4. Lerato clicks the link, lands on a page that says "Welcome — please set
   your password to continue." She types her password, submits, and is
   logged in.
5. The token is marked as used and can never be reused.

**What I need to build for this:**

- New model `apps/accounts/models.py:Invite` (token, user, expires_at, used_at)
- New endpoints:
  - `POST /api/auth/team/`           → still creates user but also makes Invite + sends email
  - `GET  /api/auth/invite/{token}/` → returns invite details if valid (for the accept page)
  - `POST /api/auth/invite/{token}/` → user posts their new password → token consumed
- New frontend page `frontend/app/(auth)/accept-invite/[token]/page.tsx`
- An email service. **Use Postmark** (Cape Town region). They charge ~R200 per
  10,000 emails. Sign up → grab API key → set `POSTMARK_TOKEN` env var. The
  Django setting is `EMAIL_BACKEND = "anymail.backends.postmark.EmailBackend"`.
- A new Django app `apps/email` (or just helpers in `apps/accounts/email.py`)
  with simple templates: `templates/email/invite.html`,
  `templates/email/password_reset.html`.

#### Step 4 — Forgot password

This **does not exist** in the demo. In prod it must.

Flow:

1. User clicks "Forgot password?" on the login page.
2. They enter their email.
3. Backend generates a reset token (same model as Invite, different `purpose`
   field), sends a link via Postmark.
4. User clicks → sets new password → logged in.

If Django's built-in `django.contrib.auth.views.PasswordResetView` works
with our custom user model and JWT setup, use it — saves a lot of code.

#### Step 5 — Multi-factor (TOTP)

Already half-installed: `django-otp` is in `INSTALLED_APPS` for prod settings
but stripped out for dev. The demo never asks for an OTP code.

In prod, **Company Admin** should be required to set up MFA on their first
login. The flow:

1. After login, if `user.mfa_enabled is False` and they're a Company Admin,
   redirect them to `/settings/mfa-setup`.
2. The page shows a QR code (use the `qrcode` Python lib).
3. They scan with Google Authenticator / 1Password / Authy.
4. They enter the 6-digit code to confirm. Backend verifies via
   `django_otp.plugins.otp_totp.models.TOTPDevice`.
5. From then on, every login asks for the code after the password.

Skip this for the first paying customer if pressed for time. Add it before
customer #5.

#### Step 6 — Login email "new device" alert

Tiny but reassuring. When someone logs in, the backend looks at their last
login IP/user-agent. If it's different, send them an email: *"A new device
just signed in to your SiteSafe account from [city, country] at [time].
Wasn't you? Click here to revoke."*

Implementation: a `post_save` signal on `User.last_login` plus a tiny
GeoIP lookup (free MaxMind DB). One day's work.

### Summary table — auth tasks

| Task                                | Demo | Prod | Where to build it |
|-------------------------------------|:----:|:----:|-------------------|
| Email + password login              |  ✅  |  ✅  | already done      |
| JWT access + refresh                |  ✅  |  ✅  | already done      |
| Lockout after 5 failed              |  ✅  |  ✅  | already done (axes) |
| Argon2 password hashing             |  ✅  |  ✅  | already done      |
| Demo dropdown on login page         |  ✅  |  ❌  | DELETE for prod   |
| `/signup` page for new tenants      |  ❌  |  ✅  | `app/(auth)/signup/page.tsx` |
| Email invite link → set password    |  ❌  |  ✅  | `apps/accounts/{Invite,email}` + Postmark |
| Forgot password flow                |  ❌  |  ✅  | `apps/accounts/password_reset.py` |
| TOTP MFA enrolment                  |  ❌  |  ✅  | `apps/accounts/mfa.py` |
| New-device email alert              |  ❌  |  ✅  | signal on `last_login` |

---

## 3. The database — SQLite must die for prod

### Today

Settings file: `backend/sitesafe/settings_dev.py`. It hard-codes:

```python
DATABASES = {"default": {
    "ENGINE": "django.db.backends.sqlite3",
    "NAME": "db.sqlite3",
}}
```

This is a single file in the project root. Easy to back up (just copy the
file). Easy to nuke (just delete the file). **Fundamentally cannot scale
beyond one user.**

### Why SQLite is wrong for prod

1. **No concurrent writes.** Two users updating two different workers at the
   same time — one of them gets locked out.
2. **No Row-Level Security.** Our whole multi-tenant safety story rests on
   Postgres RLS (`apps/core/middleware.py:TenantContextMiddleware` runs
   `SELECT set_config('app.current_tenant', ...)` per request). In SQLite
   that line is a no-op. Multi-tenant safety in dev is enforced only by
   Django filters, not by the DB itself. **A bug in one query could leak
   another tenant's data.**
3. **No backups built in.** No point-in-time recovery, no failover.

### What to swap to

Postgres 16. Three options ranked by what I'd actually do:

#### Option A (recommended): Postgres on the same Hetzner VM

The cheapest path. Just install Postgres on the box that runs the rest of the
stack. The `docker-compose.prod.yml` (which I still need to write) will have
a `postgres` service alongside `web` and `worker`.

**Pros:** simplest, ~R0 extra.
**Cons:** if the VM dies, the DB dies with it. Must run nightly `pg_dump` to
an off-box destination (Backblaze B2 is R20/month).

Use this for the first 5 customers.

#### Option B: AWS RDS in `af-south-1`

When you have ~10 paying customers, move to RDS Multi-AZ. ~R900/month for the
smallest production-grade instance.

**Pros:** automatic backups, automatic failover, point-in-time recovery to
any second within the last 7 days.
**Cons:** R900/month minimum is real money.

#### Option C: Hetzner Postgres managed (when they launch in CT)

Best of both worlds. Watch their roadmap.

### How to migrate from SQLite → Postgres

**One-time migration when going to prod:**

```bash
# On the Hetzner VM, after Postgres is set up and Django can talk to it:
cd /srv/sitesafe/backend

# 1. Run migrations on the empty Postgres DB
python manage.py migrate

# 2. (For real customers, skip this) — load demo data:
python manage.py seed_demo
```

For an existing customer with data, dump from SQLite and load into Postgres.
But our first prod customer starts fresh, so we don't actually have data to
migrate. Just run migrations on the empty Postgres DB.

### What needs to change in code

**Almost nothing.** Django's ORM is database-agnostic. The only file that
references SQLite is `settings_dev.py`. The prod settings file
(`settings.py`) already reads `DATABASE_URL` from environment:

```python
DATABASES = {"default": dj_database_url.config(default=os.environ["DATABASE_URL"], conn_max_age=60)}
```

So for prod I just set:

```bash
DATABASE_URL=postgres://sitesafe:STRONG_PW@127.0.0.1:5432/sitesafe
```

The RLS signal in `apps/core/signals.py` already only runs on Postgres
(`if connection.vendor != "postgresql": return`). So the moment we point at
Postgres, RLS turns on automatically.

### One thing to remember

The dev → prod move requires re-running **every migration in the project**
on the new Postgres database. That's because SQLite migrations and Postgres
migrations are not interchangeable (different field types, etc.). Just run
`python manage.py migrate` and let Django do it.

---

## 4. File storage — `s3://demo/heights.pdf` is a string, not a real file

### Today

Look at `apps/tenants/management/commands/seed_demo.py`:

```python
defaults={"file_url": "s3://demo/heights.pdf", ...}
```

That string is **fake**. No file exists at that URL. We just store the path
as a string so the rest of the app has something to display.

In the demo UI, when a Safety Officer "uploads" a document, we ask them to
paste a fake URL like `s3://demo/lerato-medical.pdf` and store it as a
string. There is no actual file upload.

### Why this is wrong for prod

A safety officer needs to upload an **actual scanned PDF of an actual
medical certificate**, store it securely, retrieve it later, share a link
with Eskom. The whole point.

### What to build

Already half-built in `apps/documents/views.py:presign_upload` — it generates
a pre-signed S3 URL but it's not wired into the frontend.

The flow:

1. User picks a file in the upload modal.
2. Frontend POSTs to `/api/documents/presign/` with `{filename, content_type}`.
3. Backend returns `{upload_url, key, public_url}`.
4. Frontend PUTs the file bytes directly to `upload_url` (S3 signed URL,
   bypasses our server entirely — guide §10).
5. On success, frontend POSTs to `/api/documents/worker/` with the
   `public_url` and document metadata.

### What to set up

1. Create an S3 bucket in `af-south-1` (Cape Town). Name it
   `sitesafe-prod-uploads`. Block all public access.
2. Enable versioning + lifecycle rule (move to IA storage after 90 days).
3. Enable KMS encryption (use the AWS-managed key).
4. Create an IAM user `sitesafe-app` with policy granting `PutObject`,
   `GetObject` on this bucket only.
5. Set env vars on the Hetzner VM:
   ```
   AWS_ACCESS_KEY_ID=AKIA...
   AWS_SECRET_ACCESS_KEY=...
   AWS_REGION=af-south-1
   S3_BUCKET=sitesafe-prod-uploads
   ```
6. Build the frontend drag-drop upload component. Use `react-dropzone`.

### One thing to remember

S3 file URLs are NOT public. The frontend must request a **fresh signed URL**
every time it shows a file (e.g. to display a doc in the approvals queue).
Add a `GET /api/documents/{id}/download/` endpoint that returns a temporary
download URL.

---

## 5. Email — there is no email today

### Today

`backend/sitesafe/settings.py` has no `EMAIL_*` configuration. Nightly
notification scan logs to console only:

```
[notifications] Would send: medical for Sipho Nkosi expires in 12 days
```

Nothing actually gets sent. Look at `apps/notifications/tasks.py` — there's
a hardcoded comment "TODO: real Postmark integration" and a Python `print()`
statement.

### Why this matters

The whole **point** of this product is to nag Safety Officers about
upcoming expiries before Eskom catches them. If no nagging happens, you've
just built an expensive spreadsheet.

### What to set up

1. **Sign up at Postmark** (`postmarkapp.com`). Pick the EU/Cape Town server.
   Verify the domain `sitesafe.co.za` (DNS records they tell you to add at
   Cloudflare).
2. **Add to requirements.txt**:
   ```
   django-anymail[postmark]==10.3
   ```
3. **In settings.py**:
   ```python
   EMAIL_BACKEND = "anymail.backends.postmark.EmailBackend"
   ANYMAIL = {"POSTMARK_SERVER_TOKEN": os.environ["POSTMARK_TOKEN"]}
   DEFAULT_FROM_EMAIL = "SiteSafe <noreply@sitesafe.co.za>"
   ```
4. **Replace the print statement** in
   `apps/notifications/tasks.py` with `EmailMultiAlternatives(...).send()`.
5. **Email templates** go in `backend/templates/email/`. Already have a
   stub for `expiring_doc.html`.

### What to send

| Event                          | Template                | When                      |
|--------------------------------|-------------------------|---------------------------|
| Document expires in X days     | `expiring_doc.html`     | Nightly scan, lead days   |
| Permit needs approval          | `permit_pending.html`   | Permit submitted          |
| Document approved              | `doc_approved.html`     | Officer clicks Approve    |
| Document rejected              | `doc_rejected.html`     | Officer clicks Reject (with reason) |
| Welcome / invite link          | `invite.html`           | Admin invites teammate    |
| Password reset                 | `password_reset.html`   | User clicks "forgot pw"   |
| New device login alert         | `new_device.html`       | Login from new IP         |

---

## 6. Background jobs — Celery is faking it

### Today

`backend/sitesafe/settings_dev.py`:

```python
CELERY_TASK_ALWAYS_EAGER = True
CELERY_TASK_EAGER_PROPAGATES = True
```

This means: **Celery is not actually running**. Every "background task" runs
*synchronously inside the request that triggered it*. So when you click
"Generate HSE file PDF", it blocks the HTTP request until the PDF is built
(~5-10 seconds for 50 workers).

### Why this is wrong for prod

1. Big PDF generation can take 30+ seconds. The browser will time out.
2. The nightly expiry scan can't run nightly — it only runs when someone
   visits the right page. Workers' medicals will silently expire forever.
3. Email sending blocks the HTTP request until Postmark replies.

### What to set up

1. Install **Redis** on the Hetzner VM (it's just `apt install redis-server`).
2. In `docker-compose.prod.yml` add three services:
   ```yaml
   redis:
     image: redis:7-alpine
   worker:
     build: ./backend
     command: celery -A sitesafe worker -Q default,notifications,reports -l info
   beat:
     build: ./backend
     command: celery -A sitesafe beat -l info
   ```
3. Set env vars:
   ```
   REDIS_URL=redis://redis:6379/0
   CELERY_BROKER_URL=redis://redis:6379/1
   ```
4. Remove `CELERY_TASK_ALWAYS_EAGER` from `settings.py`.
5. Define beat schedule in `apps/notifications/tasks.py`:
   ```python
   app.conf.beat_schedule = {
       "scan-expiring-docs-nightly": {
           "task": "apps.notifications.tasks.scan_expiring",
           "schedule": crontab(hour=4, minute=0),  # 04:00 SA time
       },
   }
   ```

That's it. Celery is in the requirements file already.

---

## 7. Hosting — Hetzner Cape Town VM

### What to provision

- Hetzner Cloud → CPX21 instance (3 vCPU, 4GB RAM, 80GB disk) → ~R200/month.
- OS: Ubuntu 22.04 LTS.
- Region: **Falkenstein** (no Cape Town option from Hetzner Cloud yet — but
  latency from EU to ZA is fine for an admin-tool app, and we can move to
  AWS af-south-1 if customers complain).

### What to install

```bash
apt update && apt install -y docker.io docker-compose-plugin git
git clone https://github.com/<your-handle>/sitesafe.git /srv/sitesafe
cd /srv/sitesafe
cp .env.example .env  # edit with real secrets
docker compose -f docker-compose.prod.yml up -d
```

### `.env` for prod (use a real secret manager later)

```
DJANGO_SECRET_KEY=<generate via `python -c 'import secrets; print(secrets.token_urlsafe(50))'`>
DJANGO_DEBUG=0
DJANGO_ALLOWED_HOSTS=sitesafe.co.za,www.sitesafe.co.za
DATABASE_URL=postgres://sitesafe:STRONG@postgres:5432/sitesafe
REDIS_URL=redis://redis:6379/0
CELERY_BROKER_URL=redis://redis:6379/1
AWS_REGION=af-south-1
S3_BUCKET=sitesafe-prod-uploads
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=...
POSTMARK_TOKEN=<from postmark dashboard>
SENTRY_DSN=<from sentry.io>
FIELD_ENCRYPTION_KEY=<generate with `python -c 'from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())'`>
```

**NEVER commit this file.** The `.gitignore` already has it. If it ends up
in git, **rotate every secret immediately**.

### TLS + domain

1. Buy `sitesafe.co.za` from `domains.co.za` or `register.co.za`. ~R150/year.
2. Point DNS to Cloudflare nameservers.
3. In Cloudflare, add an A record → Hetzner VM IP.
4. On the VM, run **Caddy** in front of Next.js + Django:
   ```caddyfile
   sitesafe.co.za {
       reverse_proxy /api/* django:8000
       reverse_proxy /admin/* django:8000
       reverse_proxy * next:3000
   }
   ```
5. Caddy auto-renews Let's Encrypt certs. No more thinking about TLS.

---

## 8. Frontend caching — the bug we just fixed

### What was broken

When a logged-in user clicked **Sign out**, the JWT was removed from
`localStorage` and `router.replace("/login")` ran. **But** the React Query
client kept its cache in memory. So when the next user logged in, the first
few page loads showed the previous user's data until each query staled
(default 30 seconds).

### What we did

`frontend/lib/auth.ts:logout()` now does a **hard navigation**:

```ts
window.location.href = "/login";
```

This blows away the JS heap entirely → QueryClient is reborn empty → every
query re-fetches from scratch with the new user's JWT.

`frontend/app/(auth)/login/page.tsx` does the same after a successful login:

```ts
window.location.href = "/triage";
```

So the "stale-after-login" half of the bug is fixed too.

### One thing to remember

This pattern is **only acceptable for auth state changes**. Don't use
`window.location.href` for normal navigation — it's slower than client-side
routing because the whole JS bundle reloads. Use it only when the user
identity changes.

---

## 9. Things that are **good enough as-is**

Not everything needs to change for prod. These already work the way they
should:

1. **JWT auth** — `djangorestframework-simplejwt` handles tokens. Already
   uses 30-min access + 12-hour refresh, blacklist after rotation. Don't
   touch unless you're enabling cookie-based auth.
2. **DRF exception handler** — `apps/core/exceptions.py` returns a
   consistent JSON error shape. Already good.
3. **Audit log** — `apps/audit` logs every change with actor + IP. Already
   good. Will get noisy at scale but that's tomorrow's problem.
4. **Multi-tenant model** — `TenantOwned` base + RLS signal + middleware.
   This is the most carefully-built part of the system. **Don't touch it.**
5. **RBAC** — `apps/accounts/permissions.py:role_required`. Simple, works.
6. **Rate limiting** — DRF throttles + axes lockout. Already in
   `settings.py` for prod.

---

## 10. Roles & access — the "platform role" vs "job title" trap

### Two different things called "Site Manager"

This caught me out, so it'll catch future-me out too.

**Worker job title "Site Manager"** lives in
`frontend/components/workers/add-worker-modal.tsx`:

```ts
const JOB_TITLES = [..., "Site Manager", "Safety Manager", ...];
```

This is just a label on a Worker record. The worker is **tracked by the
system** — they don't log in.

**Platform role `Role.SITE_MANAGER`** lives in
`backend/apps/accounts/models.py`:

```python
class Role(models.TextChoices):
    SITE_MANAGER = "site_manager"
```

This is who **can log into the website** as an office user. They get the
same access as a Safety Officer.

### The five "office" roles right now

| Role             | Logs in? | What they can do                                        |
|------------------|:--------:|---------------------------------------------------------|
| Company Admin    | ✅       | Everything, including managing the team page            |
| Site Manager     | ✅       | **Same as Company Admin** (also manages team)           |
| Safety Officer   | ✅       | Day-to-day compliance (workers, docs, sites, permits)   |
| Site Rep         | ✅       | Same access as Safety Officer                           |
| Supervisor       | ✅       | Permits page only                                       |

| Placeholder role  | Logs in? | What they should eventually do                         |
|-------------------|:--------:|--------------------------------------------------------|
| Principal Viewer  | ✅       | Read-only — for the principal contractor (Eskom HSE)   |
| Auditor           | ✅       | Read-only + audit log access (external auditor)        |

The placeholder roles can log in but every page returns 403 right now —
they need read-only endpoints written. Build when a real customer asks.

### The non-office "role"

`Role.WORKER` exists in the enum but **is never assigned to a User**. It's
there for a future WhatsApp bot — when a welder texts "am I cleared?" the
bot would map his phone number to a `Worker` record and reply. Different
system, different time.

---

## 11. Demo cleanup checklist (the day a real customer signs up)

This is the literal punch-list. Tick each item.

- [ ] Remove the demo dropdown from `frontend/app/(auth)/login/page.tsx`
      (delete the `DEMO_ACCOUNTS` array, the `<select>` block, the
      `NEXT_PUBLIC_DEMO` env check).
- [ ] Set `NEXT_PUBLIC_DEMO=0` (or unset it) in the prod `.env`.
- [ ] Don't run `python manage.py seed_demo` on the prod box. **Ever.**
- [ ] Set up Postmark + verify `sitesafe.co.za` domain.
- [ ] Build the `/signup` page (TODO #1).
- [ ] Build the email-invite + accept-invite flow (TODO #2).
- [ ] Build the forgot-password flow (TODO #3).
- [ ] Add Sentry DSN — every uncaught exception goes to Sentry.
- [ ] Add Healthchecks.io ping for the nightly Celery scan.
- [ ] Set up `pg_dump` cron → Backblaze B2 every night at 03:00.
- [ ] Run `docker compose -f docker-compose.prod.yml up -d` on Hetzner.
- [ ] Test signing up → inviting a teammate → accepting the invite → uploading
      a real document. End-to-end.

---

## 12. Things I deliberately did **not** build (and why)

So future-me doesn't waste a weekend rebuilding something I already decided
against.

1. **Per-row permission filtering for Supervisors.** A Supervisor logs in
   and theoretically should only see their own crew, not all workers. Right
   now they just don't see any workers (they get 403 on the workers
   endpoint). Building real per-crew filtering needs a `Crew` model + worker
   assignments. **Don't build until customer #3 asks.**
2. **Reading documents from URLs.** Some other compliance platforms let you
   paste a Google Drive link. Don't. Files must live in our S3 bucket so we
   control access, retention, encryption.
3. **Bulk approve.** The approvals page lets you approve docs one at a time.
   A "select all → approve" button feels useful but is the kind of feature
   that makes a Safety Officer rubber-stamp 50 documents without checking
   them. Compliance is the point. One at a time is the feature.
4. **Worker self-service portal.** Not happening. Workers don't have
   laptops or time. The WhatsApp bot is the only realistic worker-facing
   interface and it's a separate codebase.
5. **Custom report builder.** Reports are hard-coded (HSE file, expiry
   forecast, worker certificate). Adding a "drag-and-drop report builder"
   is a 6-month project and customers don't actually want it — they want
   the **specific** report Eskom asks for.

---

## 13. The order to do these things in

When the first paying customer says yes, do them in this order:

1. **Buy domain + DNS** (one hour). Without `sitesafe.co.za` they can't get
   to the product.
2. **Provision Hetzner VM + Docker compose** (half a day).
3. **Build `/signup` page** (one day). Because the customer needs a way to
   create their tenant.
4. **Set up Postmark + email invite flow** (one day). Because they'll want
   to invite their team within 30 minutes of signing up.
5. **Forgot-password flow** (half a day). Because someone will forget within
   a week.
6. **S3 file uploads** (one day). Because at this point they'll start
   uploading real medical certificates.
7. **Sentry + backups + healthchecks** (half a day). Because Murphy.
8. **MFA enrolment** (one day). Before customer #5.

Total: ~5 days of focused work to go from current demo → live product
serving the first customer.

---

## 14. If I forget everything else

Three things that matter more than the rest:

1. **Never commit `.env` files**. Rotate immediately if you do.
2. **Never run `seed_demo` on prod**. It would create the demo accounts
   with publicly-known passwords on the live system.
3. **Never bypass the tenant filter**. Every queryset in every view must be
   tenant-scoped. RLS is the safety net but the app should never depend on
   the safety net catching it.

— Mzwakhe (note to future self)
