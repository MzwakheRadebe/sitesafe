-- Bootstrap RLS context. Tables are created by Django migrations; this file runs once
-- at container init. The actual ENABLE ROW LEVEL SECURITY + policies are applied
-- by the post-migrate signal in apps.core.signals.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;     -- for worker name fuzzy search

-- A no-op default for app.current_tenant so queries don't blow up before middleware runs.
ALTER DATABASE sitesafe SET app.current_tenant = '';
