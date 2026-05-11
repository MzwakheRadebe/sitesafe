from django.contrib import admin
from .models import DocumentType, WorkerDocument, CompanyDocument


@admin.register(DocumentType)
class DocumentTypeAdmin(admin.ModelAdmin):
    list_display = ("name", "code", "scope", "default_validity_months", "is_legally_required")
    list_filter = ("scope", "is_legally_required")
    search_fields = ("name", "code")


@admin.register(WorkerDocument)
class WorkerDocumentAdmin(admin.ModelAdmin):
    list_display = ("worker", "document_type", "expiry_date", "status", "tenant")
    list_filter = ("status", "document_type", "tenant")
    search_fields = ("worker__full_name", "original_filename")
    date_hierarchy = "expiry_date"
    autocomplete_fields = ("worker", "document_type", "uploaded_by", "approved_by")


@admin.register(CompanyDocument)
class CompanyDocumentAdmin(admin.ModelAdmin):
    list_display = ("document_type", "expiry_date", "status", "tenant")
    list_filter = ("status", "document_type", "tenant")
    date_hierarchy = "expiry_date"
    autocomplete_fields = ("document_type", "uploaded_by", "approved_by")
