"""
Triage compute — guide §6 Flow 1, the killer flow.

Bucket every actionable item into red / amber / yellow / blue. Single endpoint,
single round trip — the frontend just renders.
"""
from datetime import date, timedelta
from django.db.models import Q

from apps.documents.models import WorkerDocument, CompanyDocument
from apps.sites.models import SiteInduction
from apps.permits.models import Permit
from apps.notifications.models import TriageSnooze


def compute(tenant_id):
    today = date.today()
    soon = today + timedelta(days=30)

    # Build snooze lookup: {(kind, item_id)} for active snoozes
    active_snoozes = set(
        TriageSnooze.objects.filter(
            tenant_id=tenant_id, snoozed_until__gte=today
        ).values_list("kind", "item_id")
    )

    def snoozed(kind, item_id):
        return (kind, str(item_id)) in active_snoozes

    red, amber, yellow, blue = [], [], [], []

    # RED — already non-compliant
    for d in WorkerDocument.objects.select_related("worker", "document_type").filter(
        status=WorkerDocument.Status.APPROVED, expiry_date__lt=today,
    )[:50]:
        if snoozed("worker_doc", d.id): continue
        red.append({
            "kind": "worker_doc",
            "id": str(d.id),
            "label": f"{d.worker.full_name} — {d.document_type.name} expired {d.expiry_date.isoformat()}",
            "deep_link": f"/workers/{d.worker_id}",
        })
    for d in CompanyDocument.objects.select_related("document_type").filter(
        status=CompanyDocument.Status.APPROVED, expiry_date__lt=today,
    )[:50]:
        if snoozed("company_doc", d.id): continue
        red.append({
            "kind": "company_doc",
            "id": str(d.id),
            "label": f"Company {d.document_type.name} expired {d.expiry_date.isoformat()}",
            "deep_link": f"/company-docs/{d.id}",
        })

    # AMBER — expires within 30 days
    amber_q = WorkerDocument.objects.select_related("worker", "document_type").filter(
        status=WorkerDocument.Status.APPROVED,
        expiry_date__gte=today, expiry_date__lte=soon,
    )[:100]
    for d in amber_q:
        if snoozed("worker_doc", d.id): continue
        amber.append({
            "kind": "worker_doc",
            "id": str(d.id),
            "label": f"{d.worker.full_name} — {d.document_type.name} expires {d.expiry_date.isoformat()}",
            "days": (d.expiry_date - today).days,
            "deep_link": f"/workers/{d.worker_id}",
        })

    permits_soon = Permit.objects.select_related("site").filter(
        status=Permit.Status.APPROVED,
        valid_to__gte=today, valid_to__lte=today + timedelta(days=7),
    )[:50]
    for p in permits_soon:
        if snoozed("permit", p.id): continue
        amber.append({
            "kind": "permit",
            "id": str(p.id),
            "label": f"{p.site.name} {p.permit_type} expires {p.valid_to.isoformat()}",
            "days": (p.valid_to - today).days,
            "deep_link": f"/permits/{p.id}",
        })

    # YELLOW — pending approval
    pending = WorkerDocument.objects.select_related("worker", "document_type").filter(
        status=WorkerDocument.Status.PENDING)[:50]
    for d in pending:
        yellow.append({
            "kind": "approval",
            "id": str(d.id),
            "label": f"{d.worker.full_name} — {d.document_type.name} pending review",
            "deep_link": "/approvals",
        })

    # BLUE — recent activity (informational)
    blue.append({"kind": "info", "label": "Last expiry scan: scheduled nightly at 04:00."})

    return {
        "as_of": today.isoformat(),
        "red": red, "amber": amber, "yellow": yellow, "blue": blue,
        "counts": {"red": len(red), "amber": len(amber),
                   "yellow": len(yellow), "blue": len(blue)},
    }
