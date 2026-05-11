from rest_framework import viewsets, mixins
from .models import Tenant
from .serializers import TenantSerializer


class CurrentTenantViewSet(mixins.RetrieveModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    """`GET /api/tenants/me/` and `PATCH /api/tenants/me/` — only ever the caller's tenant."""
    serializer_class = TenantSerializer

    def get_object(self):
        return Tenant.objects.get(pk=self.request.user.tenant_id)
