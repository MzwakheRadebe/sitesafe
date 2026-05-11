"""
Hooks into post_save / post_delete on tracked models so every state change
gets a row in the audit log automatically. Decoupled from views — adding a
new tracked model is a one-line registration.
"""
import json
from django.core.serializers import serialize
from django.db.models.signals import post_save, post_delete
from django.apps import apps as django_apps

from .middleware import record


# (app_label.ModelName, kind-string-used-in-audit-log)
TRACKED = [
    ("workers.Worker",            "worker"),
    ("documents.WorkerDocument",  "worker_document"),
    ("documents.CompanyDocument", "company_document"),
    ("sites.Site",                "site"),
    ("sites.SiteAssignment",      "site_assignment"),
    ("sites.SiteInduction",       "site_induction"),
    ("permits.Permit",            "permit"),
]


def _snapshot(instance):
    """JSON-serializable snapshot of model fields. Skips m2m relations."""
    try:
        return json.loads(serialize("json", [instance]))[0]["fields"]
    except Exception:
        return {}


def _on_save(kind):
    def handler(sender, instance, created, **kwargs):
        try:
            action = f"{kind}_created" if created else f"{kind}_updated"
            tenant_id = getattr(instance, "tenant_id", None)
            record(
                action=action,
                entity_type=kind,
                entity_id=getattr(instance, "id", None),
                after=_snapshot(instance),
                tenant_id=tenant_id,
            )
        except Exception:
            # Never let audit failure break the underlying save.
            pass
    return handler


def _on_delete(kind):
    def handler(sender, instance, **kwargs):
        try:
            tenant_id = getattr(instance, "tenant_id", None)
            record(
                action=f"{kind}_deleted",
                entity_type=kind,
                entity_id=getattr(instance, "id", None),
                before=_snapshot(instance),
                tenant_id=tenant_id,
            )
        except Exception:
            pass
    return handler


def install():
    """Called from AuditConfig.ready()."""
    for label, kind in TRACKED:
        try:
            Model = django_apps.get_model(label)
        except LookupError:
            continue
        post_save.connect(_on_save(kind), sender=Model, weak=False,
                          dispatch_uid=f"audit_save_{kind}")
        post_delete.connect(_on_delete(kind), sender=Model, weak=False,
                            dispatch_uid=f"audit_del_{kind}")
