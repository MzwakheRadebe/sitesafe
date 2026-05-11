from django.db import models
from apps.core.models import TenantOwned


class AuditLog(TenantOwned):
    """
    Append-only. We deliberately do not declare update/delete views.
    A DB-level revoke (no UPDATE/DELETE grant) is applied in prod.
    Retained 7 years per guide §12 Layer 7.
    """
    user = models.ForeignKey("accounts.User", null=True, blank=True,
                             on_delete=models.SET_NULL, related_name="+")
    action = models.CharField(max_length=80)
    entity_type = models.CharField(max_length=80)
    entity_id = models.UUIDField(null=True, blank=True)
    before_state = models.JSONField(default=dict, blank=True)
    after_state = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=400, blank=True)

    class Meta:
        indexes = [
            models.Index(fields=["tenant", "entity_type", "entity_id"]),
            models.Index(fields=["tenant", "created_at"]),
        ]
