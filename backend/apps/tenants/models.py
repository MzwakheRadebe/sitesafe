import uuid
from django.db import models
from apps.core.models import TimeStamped


class Tenant(TimeStamped):
    """
    The Tenant table is *not* itself RLS-protected — it is the keying table.
    All other tables FK to it and are filtered by RLS on tenant_id.
    """
    class Type(models.TextChoices):
        SUBBIE = "subbie", "Subcontractor"
        PRINCIPAL = "principal", "Principal"

    class Plan(models.TextChoices):
        TRIAL = "trial", "Trial"
        SMALL = "small", "Small"   # R49/worker
        MID = "mid", "Mid"         # R39/worker
        LARGE = "large", "Large"   # R29/worker

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200)
    registration_no = models.CharField(max_length=40, blank=True)
    vat_no = models.CharField(max_length=40, blank=True)
    type = models.CharField(max_length=20, choices=Type.choices, default=Type.SUBBIE)
    plan_tier = models.CharField(max_length=20, choices=Plan.choices, default=Plan.TRIAL)
    billing_status = models.CharField(max_length=20, default="active")
    settings = models.JSONField(default=dict, blank=True)

    def __str__(self): return self.name
