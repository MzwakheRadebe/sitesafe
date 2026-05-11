"""
Base model for all tenant-scoped tables.

Every business table has `tenant_id`. Postgres RLS (see signals.py) enforces
`tenant_id = current_setting('app.current_tenant')` so even a buggy view layer
cannot leak across tenants — guide §4 + §12 Layer 5.
"""
import uuid
from django.db import models


class TimeStamped(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class TenantOwned(TimeStamped):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tenant = models.ForeignKey("tenants.Tenant", on_delete=models.CASCADE,
                               related_name="+", db_index=True)

    class Meta:
        abstract = True
        # tenant_id is the most-filtered column on every table; pair it with id and
        # any high-selectivity status/expiry fields in concrete model Meta.indexes.
