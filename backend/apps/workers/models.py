from django.db import models
from apps.core.models import TenantOwned


class Worker(TenantOwned):
    class Status(models.TextChoices):
        ACTIVE = "active"
        INACTIVE = "inactive"
        TERMINATED = "terminated"

    clock_no = models.CharField(max_length=40)
    # SA ID number — encrypted at rest in prod via django-cryptography wrapper.
    # Plain CharField in dev so the same migrations work on SQLite.
    id_number = models.CharField(max_length=40, blank=True)
    full_name = models.CharField(max_length=200)
    photo_url = models.URLField(blank=True)
    dob = models.DateField(null=True, blank=True)
    gender = models.CharField(max_length=20, blank=True)
    nationality = models.CharField(max_length=60, blank=True, default="ZA")
    job_title = models.CharField(max_length=100, blank=True)
    employment_type = models.CharField(max_length=40, blank=True)
    start_date = models.DateField(null=True, blank=True)
    emergency_contact_name = models.CharField(max_length=200, blank=True)
    emergency_contact_no = models.CharField(max_length=40, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["tenant", "clock_no"], name="uniq_clock_per_tenant"),
        ]
        indexes = [
            models.Index(fields=["tenant", "status"]),
            models.Index(fields=["tenant", "full_name"]),
        ]

    def __str__(self): return f"{self.full_name} ({self.clock_no})"
