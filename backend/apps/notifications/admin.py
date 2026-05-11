from django.contrib import admin
from .models import NotificationRule, NotificationEvent, TriageSnooze


@admin.register(NotificationRule)
class NotificationRuleAdmin(admin.ModelAdmin):
    list_display = ("tenant", "document_type", "lead_days", "channels", "enabled")
    list_filter = ("enabled", "tenant")


@admin.register(NotificationEvent)
class NotificationEventAdmin(admin.ModelAdmin):
    list_display = ("entity_type", "entity_id", "lead_day", "sent_at", "tenant")
    list_filter = ("entity_type", "tenant")
    date_hierarchy = "sent_at"


@admin.register(TriageSnooze)
class TriageSnoozeAdmin(admin.ModelAdmin):
    list_display = ("kind", "item_id", "snoozed_until", "snoozed_by", "tenant")
    list_filter = ("kind", "tenant")
    date_hierarchy = "snoozed_until"
