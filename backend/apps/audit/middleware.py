"""
Stash request ctx in thread-local so model save() signals can grab user/IP
without changing every callsite. The actual write happens in `record()`.
"""
from threading import local
_ctx = local()


class AuditContextMiddleware:
    def __init__(self, get_response): self.get_response = get_response

    def __call__(self, request):
        _ctx.user = getattr(request, "user", None)
        _ctx.ip = request.META.get("HTTP_X_FORWARDED_FOR", request.META.get("REMOTE_ADDR"))
        _ctx.ua = request.META.get("HTTP_USER_AGENT", "")[:400]
        try:
            return self.get_response(request)
        finally:
            _ctx.user = _ctx.ip = _ctx.ua = None


def record(*, action, entity_type, entity_id=None, before=None, after=None, tenant_id=None):
    from .models import AuditLog
    user = getattr(_ctx, "user", None)
    if not tenant_id and user and getattr(user, "tenant_id", None):
        tenant_id = user.tenant_id
    if not tenant_id:
        return  # never write a tenant-less audit row
    AuditLog.objects.create(
        tenant_id=tenant_id,
        user=user if user and user.is_authenticated else None,
        action=action, entity_type=entity_type, entity_id=entity_id,
        before_state=before or {}, after_state=after or {},
        ip_address=getattr(_ctx, "ip", None),
        user_agent=getattr(_ctx, "ua", "") or "",
    )
