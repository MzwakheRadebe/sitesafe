from django.contrib import admin
from .models import Worker


@admin.register(Worker)
class WorkerAdmin(admin.ModelAdmin):
    list_display = ("full_name", "clock_no", "job_title", "tenant", "status")
    list_filter = ("status", "tenant", "job_title")
    search_fields = ("full_name", "clock_no", "id_number")
    ordering = ("full_name",)
