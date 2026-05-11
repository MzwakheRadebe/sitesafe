from django.contrib import admin
from .models import Site, SiteAssignment, SiteInduction


@admin.register(Site)
class SiteAdmin(admin.ModelAdmin):
    list_display = ("name", "region", "induction_validity_months", "tenant", "status")
    list_filter = ("region", "status", "tenant")
    search_fields = ("name",)


@admin.register(SiteAssignment)
class SiteAssignmentAdmin(admin.ModelAdmin):
    list_display = ("worker", "site", "start_date", "end_date", "status", "tenant")
    list_filter = ("status", "site", "tenant")
    autocomplete_fields = ("worker", "site")


@admin.register(SiteInduction)
class SiteInductionAdmin(admin.ModelAdmin):
    list_display = ("worker", "site", "completed_date", "expiry_date", "tenant")
    list_filter = ("site", "tenant")
    date_hierarchy = "expiry_date"
    autocomplete_fields = ("worker", "site")
