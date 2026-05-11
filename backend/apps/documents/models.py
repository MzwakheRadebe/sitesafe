"""
Document model — implements the three-scope rule from guide §4:
  worker-scoped, company-scoped, worker×site-scoped (in apps/sites).
"""
import uuid
from django.db import models
from apps.core.models import TenantOwned, TimeStamped


class DocumentType(TimeStamped):
    """
    Catalogue of document types. Tenant-agnostic by default (NULL tenant = system),
    but tenants can also define their own. NOT RLS-protected.
    """
    class Scope(models.TextChoices):
        WORKER = "worker"
        COMPANY = "company"
        WORKER_SITE = "worker_site"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    code = models.SlugField(max_length=80, unique=True)
    name = models.CharField(max_length=200)
    scope = models.CharField(max_length=20, choices=Scope.choices)
    default_validity_months = models.PositiveSmallIntegerField(null=True, blank=True)
    default_lead_days = models.JSONField(default=list)  # [30, 14, 7]
    required_for_job_titles = models.JSONField(default=list, blank=True)
    is_legally_required = models.BooleanField(default=False)

    def __str__(self): return self.name


class _BaseDocument(TenantOwned):
    class Status(models.TextChoices):
        PENDING = "pending_review"
        APPROVED = "approved"
        REJECTED = "rejected"
        EXPIRED = "expired"

    document_type = models.ForeignKey(DocumentType, on_delete=models.PROTECT)
    # CharField (not URLField) so we can store both s3://… object refs
    # and https://… presigned URLs. Validation belongs at the API layer.
    file_url = models.CharField(max_length=500)
    file_hash = models.CharField(max_length=64)  # sha256
    original_filename = models.CharField(max_length=255)
    file_size = models.PositiveIntegerField(default=0)
    issued_date = models.DateField(null=True, blank=True)
    expiry_date = models.DateField(null=True, blank=True)
    issuing_body = models.CharField(max_length=200, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    uploaded_by = models.ForeignKey("accounts.User", null=True, blank=True,
                                    on_delete=models.SET_NULL, related_name="+")
    approved_by = models.ForeignKey("accounts.User", null=True, blank=True,
                                    on_delete=models.SET_NULL, related_name="+")
    approved_at = models.DateTimeField(null=True, blank=True)
    rejection_reason = models.TextField(blank=True)

    class Meta:
        abstract = True


class WorkerDocument(_BaseDocument):
    worker = models.ForeignKey("workers.Worker", on_delete=models.CASCADE,
                               related_name="documents")

    class Meta:
        indexes = [
            models.Index(fields=["tenant", "expiry_date"]),
            models.Index(fields=["tenant", "status"]),
            models.Index(fields=["worker", "document_type"]),
        ]


class CompanyDocument(_BaseDocument):
    """BEE, COIDA, tax, public liability, mandatary agreements."""

    class Meta:
        indexes = [
            models.Index(fields=["tenant", "expiry_date"]),
            models.Index(fields=["tenant", "status"]),
        ]
