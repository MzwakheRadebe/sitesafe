from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.permissions import CanRaisePermits, CanApprovePermits
from apps.sites.eligibility import check as run_check
from apps.workers.models import Worker
from .models import Permit
from .serializers import PermitSerializer


class PermitViewSet(viewsets.ModelViewSet):
    serializer_class = PermitSerializer
    queryset = Permit.objects.select_related("site").prefetch_related("workers")

    def get_permissions(self):
        if self.action in ("approve", "reject"):
            return [CanApprovePermits()]
        return [CanRaisePermits()]

    def perform_create(self, serializer):
        permit = serializer.save()
        # Eligibility validation per guide §6 Flow 5
        worker_qs = Worker.objects.filter(id__in=permit.workers.values_list("id", flat=True))
        verdicts = run_check(worker_qs, permit.site, permit.valid_from, permit.valid_to)
        reds = [v for v in verdicts if v.decision == "red"]
        if reds:
            # Block submission — keep as draft, return reasons
            permit.status = Permit.Status.DRAFT
            permit.save(update_fields=["status"])
            self._eligibility_blocking = [v.__dict__ for v in reds]
        else:
            permit.status = Permit.Status.SUBMITTED
            permit.save(update_fields=["status"])
            self._eligibility_blocking = []

    def create(self, request, *args, **kwargs):
        resp = super().create(request, *args, **kwargs)
        if getattr(self, "_eligibility_blocking", None):
            resp.data = {"permit": resp.data, "eligibility_failures": self._eligibility_blocking}
            resp.status_code = status.HTTP_409_CONFLICT
        return resp

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        permit = self.get_object()
        permit.status = Permit.Status.APPROVED
        permit.approved_by = request.user
        permit.approved_at = timezone.now()
        permit.save(update_fields=["status", "approved_by", "approved_at"])
        return Response(self.get_serializer(permit).data)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        permit = self.get_object()
        permit.status = Permit.Status.REJECTED
        permit.save(update_fields=["status"])
        return Response(self.get_serializer(permit).data)
