from rest_framework import serializers
from .models import NotificationRule


class NotificationRuleSerializer(serializers.ModelSerializer):
    document_type_name = serializers.SerializerMethodField()
    document_type_code = serializers.SerializerMethodField()

    class Meta:
        model = NotificationRule
        fields = ["id", "document_type", "document_type_name", "document_type_code",
                  "lead_days", "channels", "enabled"]
        read_only_fields = ["id", "document_type_name", "document_type_code"]

    def get_document_type_name(self, obj):
        return obj.document_type.name if obj.document_type else "All document types"

    def get_document_type_code(self, obj):
        return obj.document_type.code if obj.document_type else None

    def create(self, validated):
        validated["tenant_id"] = self.context["request"].user.tenant_id
        return super().create(validated)
