# Database schema (logical view)

Postgres 16. UUID primary keys throughout. Single shared schema with **Row-Level
Security** keyed on `tenant_id` (see `apps/core/signals.py`).

```
tenants (the keying table — NOT RLS-protected)
  id (uuid pk)
  name, registration_no, vat_no
  type ENUM('subbie','principal')
  plan_tier ENUM('trial','small','mid','large')
  billing_status, settings JSONB
  created_at, updated_at

accounts_user
  id (uuid pk), tenant_id (fk → tenants, NULL allowed for super_admin)
  email (unique), password (argon2)
  full_name, mobile
  roles TEXT[]   -- {company_admin, safety_officer, site_rep, supervisor, …}
  notification_prefs JSONB, mfa_enabled BOOL
  INDEX (tenant_id, email)

workers_worker
  id, tenant_id, clock_no, id_number (encrypted)
  full_name, photo_url, dob, gender, nationality, job_title
  emergency_contact_name, emergency_contact_no
  status ENUM('active','inactive','terminated')
  UNIQUE (tenant_id, clock_no)
  INDEX (tenant_id, status), INDEX (tenant_id, full_name)
  RLS: tenant_id = current_setting('app.current_tenant')

documents_documenttype  (catalogue, NOT RLS)
  id, code (unique), name, scope ENUM('worker','company','worker_site')
  default_validity_months, default_lead_days JSONB
  required_for_job_titles JSONB, is_legally_required BOOL

documents_workerdocument
  id, tenant_id, worker_id (fk), document_type_id (fk)
  file_url, file_hash (sha256), original_filename, file_size
  issued_date, expiry_date, issuing_body
  status ENUM('pending_review','approved','rejected','expired')
  uploaded_by_id, approved_by_id, approved_at, rejection_reason
  INDEX (tenant_id, expiry_date)  ← drives nightly scan
  INDEX (tenant_id, status)
  INDEX (worker_id, document_type_id)
  RLS

documents_companydocument
  -- mirrors workerdocument minus worker_id
  INDEX (tenant_id, expiry_date), (tenant_id, status), RLS

sites_site
  id, tenant_id, name, principal_tenant_id (fk → tenants, nullable)
  region, induction_validity_months, induction_template JSONB, status
  RLS

sites_siteassignment
  id, tenant_id, worker_id, site_id, start_date, end_date, status
  INDEX (tenant_id, site_id, status), (tenant_id, worker_id, status), RLS

sites_siteinduction
  id, tenant_id, worker_id, site_id, completed_date, expiry_date, certificate_url
  INDEX (tenant_id, expiry_date), (worker_id, site_id), RLS

permits_permit
  id, tenant_id, site_id, permit_type, scope
  valid_from, valid_to, eskom_reference_no
  status ENUM('draft','submitted','approved','active','closed','rejected')
  raised_by_id, approved_by_id, approved_at
  INDEX (tenant_id, status), (tenant_id, valid_to), (site_id, status), RLS

permits_permit_workers (M2M)
  permit_id, worker_id

notifications_notificationrule
  id, tenant_id, document_type_id (nullable), lead_days JSONB, channels JSONB, enabled
  RLS

notifications_notificationevent  (dedup ledger)
  id, tenant_id, entity_type, entity_id, lead_day, sent_at, channels JSONB
  UNIQUE (tenant_id, entity_type, entity_id, lead_day)
  RLS

audit_auditlog  (append-only — REVOKE UPDATE,DELETE in prod)
  id, tenant_id, user_id, action, entity_type, entity_id
  before_state JSONB, after_state JSONB
  ip_address, user_agent, created_at
  INDEX (tenant_id, entity_type, entity_id), (tenant_id, created_at), RLS
```

### Why these indexes

- `(tenant_id, expiry_date)` on every dated table — the nightly Celery scan
  walks "documents expiring tomorrow" per tenant. Without this index it's a seq
  scan; with it the scan stays sub-second up to ~1M rows.
- `(tenant_id, status)` — the triage screen filters by status hundreds of times per day.
- `(tenant_id, full_name)` + `pg_trgm` extension — fuzzy worker search.

### RLS policy template
```sql
ALTER TABLE workers_worker ENABLE ROW LEVEL SECURITY;
ALTER TABLE workers_worker FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON workers_worker
  USING      (tenant_id::text = current_setting('app.current_tenant', true))
  WITH CHECK (tenant_id::text = current_setting('app.current_tenant', true));
```
Applied to every tenant-owned table by `apps.core.signals.apply_rls`.

### What lives outside the relational store

- **Files** (uploaded docs, photos, exported PDFs) → S3 `af-south-1`, KMS-encrypted, versioned.
- **Sessions / cache / Celery broker** → Redis.
- **Audit immutability** is enforced two ways: no DRF endpoint exposes update/delete,
  and in prod we `REVOKE UPDATE, DELETE ON audit_auditlog FROM app_user;`.
