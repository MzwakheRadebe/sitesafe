from django.contrib import admin
from django.http import JsonResponse
from django.urls import path, include
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView


def api_index(_):
    """Friendly index at /api/ — lists every mounted endpoint."""
    return JsonResponse({
        "service": "SiteSafe API",
        "version": "v1",
        "docs": "/api.md (see repo)",
        "endpoints": {
            "POST   /api/auth/token/":       "Email + password → JWT pair",
            "POST   /api/auth/refresh/":     "Rotate refresh token",
            "POST   /api/auth/register/":    "Tenant signup",
            "GET    /api/auth/me/":          "Current user",
            "GET    /api/tenants/me/":       "Current tenant",
            "GET    /api/triage/":           "Login-time triage payload",
            "GET    /api/workers/":          "List workers",
            "POST   /api/workers/":          "Create worker",
            "POST   /api/workers/import/":   "Bulk CSV import",
            "GET    /api/documents/types/":  "DocumentType catalogue",
            "GET    /api/documents/worker/": "List worker documents",
            "POST   /api/documents/presign/": "Presigned S3 upload URL",
            "GET    /api/sites/":            "List sites",
            "POST   /api/sites/{id}/readiness/": "Deployment readiness check",
            "GET    /api/permits/":          "List permits",
            "POST   /api/reports/hse-file/": "Generate HSE file PDF (async)",
            "GET    /api/reports/expiry-forecast/": "Next 90 days expiries",
            "GET    /api/audit/":            "Audit log (filterable, append-only)",
        },
        "admin": "/admin/",
        "healthz": "/healthz/",
    })


api_v1 = [
    path("", api_index),
    path("auth/token/", TokenObtainPairView.as_view()),
    path("auth/refresh/", TokenRefreshView.as_view()),
    path("auth/", include("apps.accounts.urls")),
    path("tenants/", include("apps.tenants.urls")),
    path("workers/", include("apps.workers.urls")),
    path("documents/", include("apps.documents.urls")),
    path("sites/", include("apps.sites.urls")),
    path("permits/", include("apps.permits.urls")),
    path("notifications/", include("apps.notifications.urls")),
    path("reports/", include("apps.reports.urls")),
    path("triage/", include("apps.notifications.triage_urls")),
    path("audit/", include("apps.audit.urls")),
]

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include(api_v1)),
    path("healthz/", include("apps.core.health_urls")),
]
