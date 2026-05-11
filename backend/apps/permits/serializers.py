from rest_framework import serializers
from .models import Permit


class PermitSerializer(serializers.ModelSerializer):
    class Meta:
        model = Permit
        fields = ["id", "site", "permit_type", "scope", "valid_from", "valid_to",
                  "eskom_reference_no", "status", "raised_by", "approved_by",
                  "approved_at", "workers"]
        read_only_fields = ["raised_by", "approved_by", "approved_at"]

    def create(self, validated):
        request = self.context["request"]
        validated["tenant_id"] = request.user.tenant_id
        validated["raised_by"] = request.user
        workers = validated.pop("workers", [])
        permit = super().create(validated)
        if workers:
            permit.workers.set(workers)
        return permit
