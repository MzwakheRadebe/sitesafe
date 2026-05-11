"""TenantContextMiddleware — only sets the session var on Postgres."""
from django.db import connection
from django.utils.deprecation import MiddlewareMixin


class TenantContextMiddleware(MiddlewareMixin):
    def process_request(self, request):
        if connection.vendor != "postgresql":
            return None
        user = getattr(request, "user", None)
        tenant_id = ""
        if user and user.is_authenticated and getattr(user, "tenant_id", None):
            tenant_id = str(user.tenant_id)
        with connection.cursor() as cur:
            cur.execute("SELECT set_config('app.current_tenant', %s, false)", [tenant_id])
        return None
