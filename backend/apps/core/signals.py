"""
post_migrate hook applies RLS only on Postgres. On SQLite (dev) it's a no-op.
"""
from django.db import connection
from django.db.models.signals import post_migrate
from django.dispatch import receiver

TENANT_TABLES = [
    ("accounts", "accounts_user"),
    ("workers", "workers_worker"),
    ("documents", "documents_workerdocument"),
    ("documents", "documents_companydocument"),
    ("sites", "sites_site"),
    ("sites", "sites_siteassignment"),
    ("sites", "sites_siteinduction"),
    ("permits", "permits_permit"),
    ("notifications", "notifications_notificationrule"),
    ("notifications", "notifications_notificationevent"),
    ("audit", "audit_auditlog"),
]

POLICY_SQL = """
ALTER TABLE {table} ENABLE ROW LEVEL SECURITY;
ALTER TABLE {table} FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON {table};
CREATE POLICY tenant_isolation ON {table}
  USING (tenant_id::text = current_setting('app.current_tenant', true))
  WITH CHECK (tenant_id::text = current_setting('app.current_tenant', true));
"""


@receiver(post_migrate)
def apply_rls(sender, **kwargs):
    if connection.vendor != "postgresql":
        return
    if sender.name not in {f"apps.{a}" for a, _ in TENANT_TABLES}:
        return
    with connection.cursor() as cur:
        for app_label, table in TENANT_TABLES:
            if sender.name != f"apps.{app_label}":
                continue
            cur.execute("SELECT to_regclass(%s)", [table])
            if cur.fetchone()[0]:
                cur.execute(POLICY_SQL.format(table=table))
