from django.apps import AppConfig


class AuditConfig(AppConfig):
    name = "apps.audit"

    def ready(self):
        # Connect post_save/post_delete handlers for every tracked model.
        from . import signals
        signals.install()
