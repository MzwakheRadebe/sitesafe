from django.db import models
from apps.core.models import TenantOwned
from django.conf import settings


class NotificationRule(TenantOwned):
    """Per-tenant override of default lead times. NULL document_type = applies to all."""
    document_type = models.ForeignKey("documents.DocumentType", null=True, blank=True,
                                      on_delete=models.CASCADE)
    lead_days = models.JSONField(default=list)
    channels = models.JSONField(default=list)  # ["email", "whatsapp", "sms"]
    enabled = models.BooleanField(default=True)


class NotificationEvent(TenantOwned):
    """Dedup ledger — never fire the same lead twice for the same doc."""
    entity_type = models.CharField(max_length=40)   # "WorkerDocument" | "CompanyDocument" | "Permit" | "SiteInduction"
    entity_id = models.UUIDField()
    lead_day = models.IntegerField()                # 30, 14, 7…
    sent_at = models.DateTimeField(auto_now_add=True)
    channels = models.JSONField(default=list)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["tenant", "entity_type", "entity_id", "lead_day"],
                                    name="uniq_notif_lead"),
        ]
        indexes = [models.Index(fields=["tenant", "entity_type", "entity_id"])]


class TriageSnooze(TenantOwned):
    """
    Suppress a triage item until snoozed_until.
    kind matches triage bucket kinds: worker_doc | company_doc | permit | approval.
    item_id is the UUID string of the relevant object.
    """
    kind      = models.CharField(max_length=30)
    item_id   = models.CharField(max_length=40)
    snoozed_until = models.DateField()
    snoozed_by    = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL,
        related_name="triage_snoozes",
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["tenant", "kind", "item_id"],
                                    name="uniq_triage_snooze"),
        ]
        indexes = [models.Index(fields=["tenant", "kind", "item_id"])]
