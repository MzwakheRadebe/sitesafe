import csv, io
from datetime import date
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser

from apps.accounts.permissions import IsSafetyStaff
from .models import Worker
from .serializers import WorkerSerializer


class WorkerViewSet(viewsets.ModelViewSet):
    """
    /api/workers/                 list, create
    /api/workers/{id}/            retrieve, update, delete
    /api/workers/import/          POST CSV file
    /api/workers/bulk_assign/     POST {worker_ids, site_id}
    """
    serializer_class = WorkerSerializer
    permission_classes = [IsSafetyStaff]

    def get_queryset(self):
        # RLS already filters by tenant; this just adds ordering + status filter.
        qs = Worker.objects.all().order_by("full_name")
        status_f = self.request.query_params.get("status")
        if status_f:
            qs = qs.filter(status=status_f)
        q = self.request.query_params.get("q")
        if q:
            qs = qs.filter(full_name__icontains=q)
        return qs

    @action(detail=True, methods=["get"], url_path="full")
    def full(self, request, pk=None):
        """
        One-shot endpoint for the worker detail page. Avoids 4 separate
        round-trips from the frontend (worker, docs, inductions, permits).
        """
        from apps.documents.models import WorkerDocument
        from apps.sites.models import SiteAssignment, SiteInduction
        from apps.permits.models import Permit

        worker = self.get_object()
        today = date.today()

        documents = [{
            "id": str(d.id),
            "type_code": d.document_type.code,
            "type_name": d.document_type.name,
            "issued_date": d.issued_date.isoformat() if d.issued_date else None,
            "expiry_date": d.expiry_date.isoformat() if d.expiry_date else None,
            "status": d.status,
            "issuing_body": d.issuing_body,
            "original_filename": d.original_filename,
            "days_until_expiry": (d.expiry_date - today).days if d.expiry_date else None,
        } for d in WorkerDocument.objects.filter(worker=worker)
            .select_related("document_type").order_by("expiry_date")]

        assignments = [{
            "id": str(a.id),
            "site_id": str(a.site_id),
            "site_name": a.site.name,
            "start_date": a.start_date.isoformat() if a.start_date else None,
            "end_date": a.end_date.isoformat() if a.end_date else None,
            "status": a.status,
        } for a in SiteAssignment.objects.filter(worker=worker)
            .select_related("site").order_by("-start_date")]

        inductions = [{
            "id": str(i.id),
            "site_id": str(i.site_id),
            "site_name": i.site.name,
            "completed_date": i.completed_date.isoformat() if i.completed_date else None,
            "expiry_date": i.expiry_date.isoformat() if i.expiry_date else None,
            "days_until_expiry": (i.expiry_date - today).days if i.expiry_date else None,
        } for i in SiteInduction.objects.filter(worker=worker)
            .select_related("site").order_by("-expiry_date")]

        permits = [{
            "id": str(p.id),
            "permit_type": p.permit_type,
            "site_name": p.site.name,
            "valid_from": p.valid_from.isoformat() if p.valid_from else None,
            "valid_to": p.valid_to.isoformat() if p.valid_to else None,
            "status": p.status,
        } for p in Permit.objects.filter(workers=worker)
            .select_related("site").order_by("-valid_to")[:20]]

        stats = {
            "total_docs": len(documents),
            "expired": sum(1 for d in documents
                           if d["days_until_expiry"] is not None and d["days_until_expiry"] < 0),
            "expiring_soon": sum(1 for d in documents
                                 if d["days_until_expiry"] is not None
                                 and 0 <= d["days_until_expiry"] <= 30),
            "pending": sum(1 for d in documents if d["status"] == "pending_review"),
        }

        return Response({
            "worker": WorkerSerializer(worker, context={"request": request}).data,
            "documents": documents,
            "assignments": assignments,
            "inductions": inductions,
            "permits": permits,
            "stats": stats,
        })

    @action(detail=False, methods=["post"], parser_classes=[MultiPartParser], url_path="import")
    def bulk_import(self, request):
        f = request.FILES.get("file")
        if not f:
            return Response({"error": "file required"}, status=400)
        decoded = io.TextIOWrapper(f.file, encoding="utf-8")
        reader = csv.DictReader(decoded)
        created = 0
        objs = []
        for row in reader:
            objs.append(Worker(
                tenant_id=request.user.tenant_id,
                clock_no=row["clock_no"].strip(),
                full_name=row["full_name"].strip(),
                id_number=row.get("id_number", "").strip(),
                job_title=row.get("job_title", "").strip(),
            ))
            if len(objs) >= 500:
                Worker.objects.bulk_create(objs, ignore_conflicts=True)
                created += len(objs); objs = []
        if objs:
            Worker.objects.bulk_create(objs, ignore_conflicts=True)
            created += len(objs)
        return Response({"created": created}, status=status.HTTP_201_CREATED)
