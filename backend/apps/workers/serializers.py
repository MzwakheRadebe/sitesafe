from rest_framework import serializers
from .models import Worker


class WorkerSerializer(serializers.ModelSerializer):
    # ID number masked in list views — full only on retrieve+permission (Phase 2 wiring)
    id_number_masked = serializers.SerializerMethodField()

    class Meta:
        model = Worker
        fields = ["id", "clock_no", "full_name", "id_number", "id_number_masked",
                  "photo_url", "dob", "gender", "nationality", "job_title",
                  "employment_type", "start_date", "emergency_contact_name",
                  "emergency_contact_no", "status"]
        extra_kwargs = {"id_number": {"write_only": True}}

    def get_id_number_masked(self, obj):
        if not obj.id_number:
            return ""
        return "X" * (len(obj.id_number) - 4) + obj.id_number[-4:]

    def create(self, validated):
        validated["tenant_id"] = self.context["request"].user.tenant_id
        return super().create(validated)
