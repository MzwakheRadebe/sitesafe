from django.contrib import admin
from .models import Permit


@admin.register(Permit)
class PermitAdmin(admin.ModelAdmin):
    list_display = ("permit_type", "site", "valid_from", "valid_to", "status", "tenant")
    list_filter = ("status", "permit_type", "site", "tenant")
    date_hierarchy = "valid_to"
    autocomplete_fields = ("site", "raised_by", "approved_by")
    filter_horizontal = ("workers",)
