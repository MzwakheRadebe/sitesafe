from django.contrib import admin
from .models import AuditLog


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    """Read-only — audit log is append-only by design (guide §12 Layer 7)."""
    list_display = ("created_at", "user", "action", "entity_type", "entity_id", "tenant")
    list_filter = ("action", "entity_type", "tenant")
    search_fields = ("user__email", "entity_type", "ip_address")
    date_hierarchy = "created_at"
    readonly_fields = [f.name for f in AuditLog._meta.fields]

    def has_add_permission(self, request):     return False
    def has_change_permission(self, *a, **k):  return False
    def has_delete_permission(self, *a, **k):  return False
