"""
Nightly expiry scan + dispatch. Per-tenant parallel for scalability (guide §10).
"""
from datetime import date, timedelta
from celery import shared_task
from django.db import IntegrityError, connection

from apps.tenants.models import Tenant
from apps.documents.models import WorkerDocument, CompanyDocument, DocumentType
from apps.sites.models import SiteInduction
from apps.permits.models import Permit
from .models import NotificationEvent
from . import providers


def _set_tenant(tenant_id):
    with connection.cursor() as cur:
        cur.execute("SELECT set_config('app.current_tenant', %s, false)", [str(tenant_id)])


@shared_task(name="apps.notifications.tasks.scan_expiries")
def scan_expiries():
    """Fan out — one task per tenant for true parallel processing."""
    for t in Tenant.objects.values_list("id", flat=True):
        scan_tenant.delay(str(t))


@shared_task(name="apps.notifications.tasks.scan_tenant")
def scan_tenant(tenant_id: str):
    _set_tenant(tenant_id)
    today = date.today()

    # Group expirations by recipient + dedup window — guide §13 alert fatigue rules
    candidates = []
    for d in WorkerDocument.objects.filter(
        status=WorkerDocument.Status.APPROVED, expiry_date__isnull=False
    ).select_related("document_type", "worker"):
        leads = d.document_type.default_lead_days or [30, 14, 7]
        for lead in leads:
            if d.expiry_date == today + timedelta(days=lead):
                candidates.append(("WorkerDocument", d, lead))

    for d in CompanyDocument.objects.filter(
        status=CompanyDocument.Status.APPROVED, expiry_date__isnull=False
    ).select_related("document_type"):
        for lead in d.document_type.default_lead_days or [30, 14, 7]:
            if d.expiry_date == today + timedelta(days=lead):
                candidates.append(("CompanyDocument", d, lead))

    for ind in SiteInduction.objects.all():
        for lead in [21, 7]:
            if ind.expiry_date == today + timedelta(days=lead):
                candidates.append(("SiteInduction", ind, lead))

    for p in Permit.objects.filter(status=Permit.Status.APPROVED):
        for lead in [5, 3, 1]:
            if p.valid_to == today + timedelta(days=lead):
                candidates.append(("Permit", p, lead))

    for kind, obj, lead in candidates:
        try:
            NotificationEvent.objects.create(
                tenant_id=tenant_id, entity_type=kind, entity_id=obj.id,
                lead_day=lead, channels=["email"],
            )
        except IntegrityError:
            continue  # already sent for this lead window
        dispatch.delay(tenant_id, kind, str(obj.id), lead)


@shared_task(name="apps.notifications.tasks.dispatch", autoretry_for=(Exception,), max_retries=3)
def dispatch(tenant_id: str, kind: str, entity_id: str, lead: int):
    from apps.accounts.models import User, Role
    _set_tenant(tenant_id)
    recipients = User.objects.filter(roles__contains=[Role.SAFETY_OFFICER])
    subject = f"[SiteSafe] {kind} expires in {lead} days"
    body = f"Heads up: {kind} {entity_id} expires in {lead} days. Open the triage screen."
    for u in recipients:
        providers.send_email(u.email, subject, body)
        if lead <= 14 and u.mobile:
            providers.send_whatsapp(u.mobile, "expiry_alert", {"days": lead})


@shared_task(name="apps.notifications.tasks.weekly_digest")
def weekly_digest():
    """Mon morning 7am — opt-out, not opt-in (guide §13)."""
    # Simplified: real impl assembles a per-tenant summary. Stubbed for MVP.
    return "ok"
