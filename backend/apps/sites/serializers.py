from rest_framework import serializers
from .models import Site, SiteAssignment, SiteInduction


class _TenantInjectMixin:
    def create(self, validated):
        validated["tenant_id"] = self.context["request"].user.tenant_id
        return super().create(validated)


class SiteSerializer(_TenantInjectMixin, serializers.ModelSerializer):
    class Meta:
        model = Site
        fields = ["id", "name", "principal_tenant", "region",
                  "induction_validity_months", "induction_template", "status"]


class SiteAssignmentSerializer(_TenantInjectMixin, serializers.ModelSerializer):
    class Meta:
        model = SiteAssignment
        fields = ["id", "worker", "site", "start_date", "end_date", "status"]


class SiteInductionSerializer(_TenantInjectMixin, serializers.ModelSerializer):
    class Meta:
        model = SiteInduction
        fields = ["id", "worker", "site", "completed_date", "expiry_date", "certificate_url"]
