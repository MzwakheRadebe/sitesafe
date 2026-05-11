from django.db import models
from apps.core.models import TenantOwned


class Permit(TenantOwned):
    class Status(models.TextChoices):
        DRAFT = "draft"
        SUBMITTED = "submitted"
        APPROVED = "approved"
        ACTIVE = "active"
        CLOSED = "closed"
        REJECTED = "rejected"

    site = models.ForeignKey("sites.Site", on_delete=models.PROTECT, related_name="permits")
    permit_type = models.CharField(max_length=80)         # e.g. "Hot Work", "Confined Space"
    scope = models.TextField(blank=True)
    valid_from = models.DateField()
    valid_to = models.DateField()
    eskom_reference_no = models.CharField(max_length=80, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    raised_by = models.ForeignKey("accounts.User", null=True, blank=True,
                                  on_delete=models.SET_NULL, related_name="+")
    approved_by = models.ForeignKey("accounts.User", null=True, blank=True,
                                    on_delete=models.SET_NULL, related_name="+")
    approved_at = models.DateTimeField(null=True, blank=True)
    workers = models.ManyToManyField("workers.Worker", related_name="permits", blank=True)

    class Meta:
        indexes = [
            models.Index(fields=["tenant", "status"]),
            models.Index(fields=["tenant", "valid_to"]),
            models.Index(fields=["site", "status"]),
        ]
