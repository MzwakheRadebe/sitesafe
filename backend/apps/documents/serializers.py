from datetime import date
from rest_framework import serializers
from .models import DocumentType, WorkerDocument, CompanyDocument


class DocumentTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = DocumentType
        fields = "__all__"


class _DocumentBaseSerializer(serializers.ModelSerializer):
    days_until_expiry = serializers.SerializerMethodField()

    def get_days_until_expiry(self, obj):
        if not obj.expiry_date: return None
        return (obj.expiry_date - date.today()).days

    def create(self, validated):
        validated["tenant_id"] = self.context["request"].user.tenant_id
        validated["uploaded_by"] = self.context["request"].user
        return super().create(validated)


class WorkerDocumentSerializer(_DocumentBaseSerializer):
    class Meta:
        model = WorkerDocument
        fields = ["id", "worker", "document_type", "file_url", "file_hash",
                  "original_filename", "file_size", "issued_date", "expiry_date",
                  "issuing_body", "status", "rejection_reason",
                  "uploaded_by", "approved_by", "approved_at", "days_until_expiry"]
        read_only_fields = ["uploaded_by", "approved_by", "approved_at"]


class CompanyDocumentSerializer(_DocumentBaseSerializer):
    class Meta:
        model = CompanyDocument
        fields = ["id", "document_type", "file_url", "file_hash", "original_filename",
                  "file_size", "issued_date", "expiry_date", "issuing_body", "status",
                  "rejection_reason", "uploaded_by", "approved_by", "approved_at",
                  "days_until_expiry"]
        read_only_fields = ["uploaded_by", "approved_by", "approved_at"]
