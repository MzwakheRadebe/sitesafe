from datetime import date
from rest_framework import viewsets, status
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.accounts.permissions import IsSafetyStaff
from apps.workers.models import Worker
from .models import Site, SiteAssignment, SiteInduction
from .serializers import SiteSerializer, SiteAssignmentSerializer, SiteInductionSerializer
from .eligibility import check as run_check


class SiteViewSet(viewsets.ModelViewSet):
    serializer_class = SiteSerializer
    permission_classes = [IsSafetyStaff]
    queryset = Site.objects.all().order_by("name")

    @action(detail=True, methods=["post"], url_path="readiness")
    def readiness(self, request, pk=None):
        """POST /sites/{id}/readiness/  body: {worker_ids: [...], start, end}"""
        site = self.get_object()
        worker_ids = request.data.get("worker_ids", [])
        start = date.fromisoformat(request.data["start"])
        end = date.fromisoformat(request.data["end"])
        workers = Worker.objects.filter(id__in=worker_ids).only(
            "id", "full_name", "job_title")
        verdicts = run_check(workers, site, start, end)
        return Response([v.__dict__ for v in verdicts])

    @action(detail=True, methods=["get"], url_path="full")
    def full(self, request, pk=None):
        """
        Site detail bundle — site + active assignments + inductions + recent permits.
        One round-trip to populate the site detail page.
        """
        from apps.permits.models import Permit
        site = self.get_object()
        today = date.today()

        assignments = [{
            "id": str(a.id),
            "worker_id": str(a.worker_id),
            "worker_name": a.worker.full_name,
            "worker_clock_no": a.worker.clock_no,
            "worker_job_title": a.worker.job_title,
            "start_date": a.start_date.isoformat() if a.start_date else None,
            "end_date": a.end_date.isoformat() if a.end_date else None,
            "status": a.status,
        } for a in SiteAssignment.objects.filter(site=site)
            .select_related("worker").order_by("-start_date")]

        inductions = [{
            "id": str(i.id),
            "worker_id": str(i.worker_id),
            "worker_name": i.worker.full_name,
            "worker_clock_no": i.worker.clock_no,
            "completed_date": i.completed_date.isoformat() if i.completed_date else None,
            "expiry_date": i.expiry_date.isoformat() if i.expiry_date else None,
            "days_until_expiry": (i.expiry_date - today).days if i.expiry_date else None,
        } for i in SiteInduction.objects.filter(site=site)
            .select_related("worker").order_by("-expiry_date")]

        permits = [{
            "id": str(p.id),
            "permit_type": p.permit_type,
            "valid_from": p.valid_from.isoformat() if p.valid_from else None,
            "valid_to": p.valid_to.isoformat() if p.valid_to else None,
            "status": p.status,
            "worker_count": p.workers.count(),
        } for p in Permit.objects.filter(site=site)
            .order_by("-valid_from")[:25]]

        stats = {
            "active_assignments": sum(1 for a in assignments if a["status"] == "active"),
            "valid_inductions":   sum(1 for i in inductions
                                      if i["days_until_expiry"] is not None
                                      and i["days_until_expiry"] >= 0),
            "expired_inductions": sum(1 for i in inductions
                                      if i["days_until_expiry"] is not None
                                      and i["days_until_expiry"] < 0),
            "open_permits":       sum(1 for p in permits
                                      if p["status"] in ("submitted", "approved", "active")),
        }

        return Response({
            "site": SiteSerializer(site, context={"request": request}).data,
            "assignments": assignments,
            "inductions": inductions,
            "permits": permits,
            "stats": stats,
        })


class SiteAssignmentViewSet(viewsets.ModelViewSet):
    serializer_class = SiteAssignmentSerializer
    permission_classes = [IsSafetyStaff]
    queryset = SiteAssignment.objects.select_related("worker", "site")


class SiteInductionViewSet(viewsets.ModelViewSet):
    serializer_class = SiteInductionSerializer
    permission_classes = [IsSafetyStaff]
    queryset = SiteInduction.objects.select_related("worker", "site").order_by("-completed_date")
