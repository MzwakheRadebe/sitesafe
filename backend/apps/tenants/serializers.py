from rest_framework import serializers
from .models import Tenant


class TenantSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tenant
        fields = ["id", "name", "registration_no", "vat_no", "type", "plan_tier", "billing_status"]
        read_only_fields = ["id", "billing_status"]
