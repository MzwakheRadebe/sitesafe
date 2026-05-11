from datetime import date, timedelta
from rest_framework import viewsets, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.accounts.permissions import IsSafetyStaff
from .models import NotificationRule, TriageSnooze
from .serializers import NotificationRuleSerializer
from .triage import compute


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def triage(request):
    return Response(compute(request.user.tenant_id))


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def snooze(request):
    """
    POST /api/triage/snooze/
    body: { kind, item_id, days }   default days = 7
    """
    kind    = request.data.get("kind", "")
    item_id = request.data.get("item_id", "")
    days    = int(request.data.get("days", 7))

    if not kind or not item_id:
        return Response({"error": "kind and item_id required"}, status=400)

    TriageSnooze.objects.update_or_create(
        tenant_id=request.user.tenant_id,
        kind=kind,
        item_id=item_id,
        defaults={
            "snoozed_until": date.today() + timedelta(days=days),
            "snoozed_by": request.user,
        },
    )
    return Response({"snoozed_until": (date.today() + timedelta(days=days)).isoformat()},
                    status=status.HTTP_200_OK)


@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def unsnooze(request):
    """
    DELETE /api/triage/snooze/
    body: { kind, item_id }
    """
    TriageSnooze.objects.filter(
        tenant_id=request.user.tenant_id,
        kind=request.data.get("kind"),
        item_id=request.data.get("item_id"),
    ).delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


class NotificationRuleViewSet(viewsets.ModelViewSet):
    """Per-tenant override of default lead times + channels per DocumentType."""
    serializer_class = NotificationRuleSerializer
    permission_classes = [IsSafetyStaff]

    def get_queryset(self):
        return (NotificationRule.objects
                .select_related("document_type")
                .order_by("document_type__name"))
