from django.db import models
from apps.core.models import TenantOwned


class Site(TenantOwned):
    name = models.CharField(max_length=200)
    principal_tenant = models.ForeignKey("tenants.Tenant", null=True, blank=True,
                                         on_delete=models.SET_NULL, related_name="+")
    region = models.CharField(max_length=100, blank=True)
    induction_validity_months = models.PositiveSmallIntegerField(default=12)
    induction_template = models.JSONField(default=dict, blank=True)
    status = models.CharField(max_length=20, default="active")

    class Meta:
        indexes = [models.Index(fields=["tenant", "status"])]


class SiteAssignment(TenantOwned):
    worker = models.ForeignKey("workers.Worker", on_delete=models.CASCADE,
                               related_name="assignments")
    site = models.ForeignKey(Site, on_delete=models.CASCADE, related_name="assignments")
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=20, default="active")  # active|closed

    class Meta:
        indexes = [
            models.Index(fields=["tenant", "site", "status"]),
            models.Index(fields=["tenant", "worker", "status"]),
        ]


class SiteInduction(TenantOwned):
    """The worker × site doc — the third scope from §4."""
    worker = models.ForeignKey("workers.Worker", on_delete=models.CASCADE,
                               related_name="inductions")
    site = models.ForeignKey(Site, on_delete=models.CASCADE, related_name="inductions")
    completed_date = models.DateField()
    expiry_date = models.DateField()
    certificate_url = models.URLField(blank=True)

    class Meta:
        indexes = [
            models.Index(fields=["tenant", "expiry_date"]),
            models.Index(fields=["worker", "site"]),
        ]
