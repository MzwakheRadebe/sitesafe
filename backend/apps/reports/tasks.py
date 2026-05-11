"""
HSE file PDF generation. WeasyPrint is heavy on Windows, so we import it lazily.
"""
from celery import shared_task
from django.template.loader import render_to_string
from django.db import connection

from apps.sites.models import Site
from apps.workers.models import Worker
from apps.documents.models import CompanyDocument
from apps.permits.models import Permit


def _set_tenant(tenant_id):
    if connection.vendor != "postgresql":
        return
    with connection.cursor() as cur:
        cur.execute("SELECT set_config('app.current_tenant', %s, false)", [str(tenant_id)])


@shared_task(name="apps.reports.tasks.generate_hse_file")
def generate_hse_file(tenant_id: str, site_id: str, requested_by_email: str):
    _set_tenant(tenant_id)
    site = Site.objects.get(id=site_id)
    workers = list(
        Worker.objects.filter(assignments__site=site, status=Worker.Status.ACTIVE).distinct()
        .prefetch_related("documents__document_type", "inductions")
    )
    company_docs = list(CompanyDocument.objects.select_related("document_type")
                        .filter(status=CompanyDocument.Status.APPROVED))
    permits = list(Permit.objects.filter(site=site).order_by("-valid_from")[:50])

    html_str = render_to_string("reports/hse_file.html", {
        "site": site, "workers": workers, "company_docs": company_docs, "permits": permits,
        "watermark": f"Generated for {requested_by_email}",
    })
    try:
        from weasyprint import HTML
        pdf_bytes = HTML(string=html_str).write_pdf()
        return {"size": len(pdf_bytes), "site": str(site_id)}
    except Exception as exc:
        return {"size": 0, "site": str(site_id), "error": str(exc)}
