# API surface — v1

Base URL: `/api`. Auth via JWT (`Authorization: Bearer <access>`). All endpoints
except `auth/*` require an authenticated user; tenant_id is derived from the
JWT and pinned on the DB session by `TenantContextMiddleware`.

| Method | Path                                | Purpose                                | Permission                      |
|--------|-------------------------------------|----------------------------------------|---------------------------------|
| POST   | `/auth/token/`                      | Email + password → JWT pair            | anon                            |
| POST   | `/auth/refresh/`                    | Rotate refresh                         | anon                            |
| POST   | `/auth/register/`                   | Tenant signup (creates Company Admin)  | anon                            |
| GET    | `/auth/me/`                         | Current user profile                   | authenticated                   |
| GET    | `/tenants/me/`                      | Tenant profile                         | authenticated                   |
| PATCH  | `/tenants/me/`                      | Update tenant settings                 | Company Admin                   |
| GET    | `/triage/`                          | **Login-time triage payload (Flow 1)** | authenticated                   |
| GET    | `/workers/`                         | List workers (paginated)               | Safety staff                    |
| POST   | `/workers/`                         | Create worker                          | Safety staff                    |
| GET    | `/workers/{id}/`                    | Retrieve                               | Safety staff                    |
| PATCH  | `/workers/{id}/`                    | Update                                 | Safety staff                    |
| DELETE | `/workers/{id}/`                    | Soft-delete (Phase 2)                  | Company Admin                   |
| POST   | `/workers/import/`                  | Bulk CSV import                        | Safety staff                    |
| GET    | `/documents/types/`                 | DocumentType catalogue                 | authenticated                   |
| GET    | `/documents/worker/`                | List worker documents                  | Safety staff                    |
| POST   | `/documents/worker/`                | Create after S3 upload                 | Safety staff                    |
| POST   | `/documents/worker/{id}/approve/`   | Approve                                | Safety staff                    |
| POST   | `/documents/worker/{id}/reject/`    | Reject with reason                     | Safety staff                    |
| GET/POST | `/documents/company/`             | Company-scoped docs                    | Safety staff                    |
| POST   | `/documents/presign/`               | Pre-signed S3 PUT URL                  | authenticated                   |
| GET/POST | `/sites/`                         | List/create sites                      | Safety staff                    |
| POST   | `/sites/{id}/readiness/`            | **Deployment readiness (Flow 3)**       | Safety staff                    |
| GET/POST | `/sites/inductions/`              | Worker × site inductions               | Safety staff                    |
| GET/POST | `/sites/assignments/`             | Worker × site assignments              | Safety staff                    |
| GET    | `/permits/`                         | List permits                           | Supervisor+                     |
| POST   | `/permits/`                         | Raise permit (auto-validates)          | Supervisor+                     |
| POST   | `/permits/{id}/approve/`            | Approve                                | Site Rep+                       |
| POST   | `/permits/{id}/reject/`             | Reject                                 | Site Rep+                       |
| POST   | `/reports/hse-file/`                | **HSE file PDF (async, Flow 7)**        | Safety staff                    |
| GET    | `/reports/expiry-forecast/`         | Next 90 days expiry list               | Safety staff                    |

### Eligibility check response shape
```json
[
  {"worker_id":"…","full_name":"J Mokoena","decision":"red",
   "reasons":["Site induction expires 2026-05-12 — before 2026-05-18"]},
  {"worker_id":"…","full_name":"S Nkosi","decision":"green","reasons":[]}
]
```

### Triage response shape
```json
{
  "as_of": "2026-04-25",
  "counts": {"red": 2, "amber": 7, "yellow": 3, "blue": 1},
  "red":    [{"kind":"worker_doc","label":"…","deep_link":"/workers/abc"}],
  "amber":  [...], "yellow": [...], "blue": [...]
}
```

---

## Pagination, throttling, errors

- Pagination: LimitOffsetPagination, default `limit=50`, max `200`.
- Throttling: 600/min per user, 60/min per anon (DRF defaults overridden in settings).
- Error envelope: `{ "error": { "code": "...", "message": "...", "fields": {...} } }`.

## What's deliberately *not* in v1

OCR auto-extraction, worker portability, public REST API, webhooks, native mobile,
in-app messaging, real-time presence — all Phase 2+ per guide §5.
