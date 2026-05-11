from django.contrib import admin
from .models import Tenant


@admin.register(Tenant)
class TenantAdmin(admin.ModelAdmin):
    list_display = ("name", "type", "plan_tier", "billing_status", "created_at")
    list_filter = ("type", "plan_tier", "billing_status")
    search_fields = ("name", "registration_no", "vat_no")
