from rest_framework import viewsets

from apps.accounts.permissions import IsSafetyStaff
from .models import AuditLog
from .serializers import AuditLogSerializer


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Read-only listing — the underlying model is append-only (guide §12 Layer 7).
    Filters: entity_type, action, user, from, to.
    """
    serializer_class = AuditLogSerializer
    permission_classes = [IsSafetyStaff]

    def get_queryset(self):
        qs = AuditLog.objects.select_related("user").order_by("-created_at")
        p = self.request.query_params

        entity = p.get("entity_type")
        if entity:
            qs = qs.filter(entity_type=entity)
        action = p.get("action")
        if action:
            qs = qs.filter(action=action)
        user = p.get("user")
        if user:
            qs = qs.filter(user_id=user)
        date_from = p.get("from")
        if date_from:
            qs = qs.filter(created_at__date__gte=date_from)
        date_to = p.get("to")
        if date_to:
            qs = qs.filter(created_at__date__lte=date_to)
        return qs
