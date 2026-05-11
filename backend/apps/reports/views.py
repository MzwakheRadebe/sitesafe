from datetime import date, timedelta
from django.http import HttpResponse, JsonResponse
from django.shortcuts import get_object_or_404
from django.template.loader import render_to_string
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.accounts.permissions import IsSafetyStaff
from apps.documents.models import WorkerDocument
from apps.workers.models import Worker
from apps.sites.models import SiteInduction
from .tasks import generate_hse_file


@api_view(["POST"])
@permission_classes([IsSafetyStaff])
def export_hse_file(request):
    """
    POST /api/reports/hse-file/   body: { site_id: "..." }

    Generates the HSE compliance pack for a site and returns it directly as a
    download (PDF if WeasyPrint is installed, HTML otherwise — browser can
    File → Print → Save as PDF).

    The Celery-based email approach is kept for production where email is wired
    up; in dev we skip the queue and stream the file straight back.
    """
    from apps.sites.models import Site
    from apps.documents.models import CompanyDocument
    from apps.permits.models import Permit

    site_id = request.data.get("site_id")
    if not site_id:
        return Response({"error": "site_id required"}, status=400)

    try:
        site = Site.objects.get(id=site_id, tenant=request.user.tenant)
    except Site.DoesNotExist:
        return Response({"error": "Site not found."}, status=404)

    workers = list(
        Worker.objects.filter(
            assignments__site=site, status=Worker.Status.ACTIVE, tenant=request.user.tenant
        ).distinct().prefetch_related("documents__document_type", "inductions")
    )
    company_docs = list(
        CompanyDocument.objects.select_related("document_type")
        .filter(status=CompanyDocument.Status.APPROVED, tenant=request.user.tenant)
    )
    permits = list(Permit.objects.filter(site=site).order_by("-valid_from")[:50])

    html_str = render_to_string("reports/hse_file.html", {
        "site":       site,
        "workers":    workers,
        "company_docs": company_docs,
        "permits":    permits,
        "watermark":  f"Generated for {request.user.email}",
        "today":      date.today(),
    })

    safe_name = site.name.replace(" ", "_").replace("/", "-")[:40]
    filename_base = f"HSE_file_{safe_name}"

    try:
        from weasyprint import HTML
        pdf_bytes = HTML(string=html_str).write_pdf()
        resp = HttpResponse(pdf_bytes, content_type="application/pdf")
        resp["Content-Disposition"] = f'attachment; filename="{filename_base}.pdf"'
        return resp
    except ImportError:
        # Dev without WeasyPrint — return HTML so the browser can print it
        resp = HttpResponse(html_str, content_type="text/html; charset=utf-8")
        resp["X-PDF-Fallback"] = "weasyprint-not-installed"
        return resp
    except Exception as exc:
        return JsonResponse({"error": "PDF generation failed", "detail": str(exc)}, status=500)


@api_view(["GET"])
@permission_classes([IsSafetyStaff])
def worker_certificate(request, worker_id):
    """
    GET /api/reports/worker/{id}/certificate/
    Synchronous PDF — small enough to generate in-process.
    Falls back to HTML if WeasyPrint isn't installed (Windows dev convenience).
    """
    worker = get_object_or_404(Worker, id=worker_id)
    today = date.today()
    soon = today + timedelta(days=30)

    # Annotate documents with helpful flags for the template
    docs = list(WorkerDocument.objects.filter(worker=worker)
                .select_related("document_type")
                .order_by("expiry_date"))
    for d in docs:
        d.is_expired = bool(d.expiry_date and d.expiry_date < today)
        d.is_expiring = bool(d.expiry_date and today <= d.expiry_date <= soon)

    inductions = list(SiteInduction.objects.filter(worker=worker)
                      .select_related("site")
                      .order_by("-expiry_date"))
    for i in inductions:
        i.is_expired = bool(i.expiry_date and i.expiry_date < today)

    stats = {
        "total":    len(docs),
        "valid":    sum(1 for d in docs if d.status == "approved" and not d.is_expired),
        "expiring": sum(1 for d in docs if d.is_expiring and d.status == "approved"),
        "expired":  sum(1 for d in docs if d.is_expired and d.status == "approved"),
    }

    html_str = render_to_string("reports/worker_certificate.html", {
        "worker":       worker,
        "tenant":       request.user.tenant,
        "today":        today,
        "requested_by": request.user.email,
        "documents":    docs,
        "inductions":   inductions,
        "stats":        stats,
    })

    fmt = request.query_params.get("format", "pdf")
    filename_base = f"compliance_{worker.clock_no or worker.id}"

    if fmt == "html":
        return HttpResponse(html_str, content_type="text/html; charset=utf-8")

    try:
        from weasyprint import HTML
        pdf_bytes = HTML(string=html_str).write_pdf()
        resp = HttpResponse(pdf_bytes, content_type="application/pdf")
        resp["Content-Disposition"] = f'attachment; filename="{filename_base}.pdf"'
        return resp
    except ImportError:
        # Dev convenience: WeasyPrint isn't installed → return HTML the browser can print to PDF.
        resp = HttpResponse(html_str, content_type="text/html; charset=utf-8")
        resp["X-PDF-Fallback"] = "weasyprint-not-installed"
        return resp
    except Exception as exc:
        return JsonResponse({"error": "PDF generation failed", "detail": str(exc)}, status=500)


@api_view(["GET"])
@permission_classes([IsSafetyStaff])
def expiry_forecast(request):
    """Next 90 days, grouped by month."""
    today = date.today()
    horizon = today + timedelta(days=90)
    rows = (WorkerDocument.objects
            .filter(status=WorkerDocument.Status.APPROVED,
                    expiry_date__range=(today, horizon))
            .select_related("worker", "document_type")
            .order_by("expiry_date"))
    data = [{
        "id": str(r.id),
        "worker": r.worker.full_name,
        "doc": r.document_type.name,
        "expiry": r.expiry_date.isoformat(),
        "days": (r.expiry_date - today).days,
    } for r in rows]
    return Response({"items": data, "count": len(data)})
