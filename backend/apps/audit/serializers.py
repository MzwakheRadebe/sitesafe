from rest_framework import serializers
from .models import AuditLog


class AuditLogSerializer(serializers.ModelSerializer):
    user_email     = serializers.SerializerMethodField()
    user_full_name = serializers.SerializerMethodField()

    class Meta:
        model = AuditLog
        fields = ["id", "created_at", "user", "user_email", "user_full_name",
                  "action", "entity_type", "entity_id",
                  "before_state", "after_state",
                  "ip_address", "user_agent"]
        read_only_fields = fields

    def get_user_email(self, obj):
        return obj.user.email if obj.user else None

    def get_user_full_name(self, obj):
        return obj.user.full_name if obj.user else None
