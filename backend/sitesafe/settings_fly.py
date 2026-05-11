"""
Production settings for Fly.io demo deployment.
- SQLite stored on the persistent volume at /data/db.sqlite3
- No Redis (locmem cache, eager Celery)
- WhiteNoise for static files
"""
import os

# Provide stubs so the base settings.py imports cleanly
os.environ.setdefault("DATABASE_URL", "sqlite:////data/db.sqlite3")
os.environ.setdefault("REDIS_URL", "memory://")
os.environ.setdefault("CELERY_BROKER_URL", "memory://")

from .settings import *  # noqa: E402,F401,F403

# ── Database — SQLite on Fly volume ──────────────────────────────────────────
DATABASES = {"default": {
    "ENGINE": "django.db.backends.sqlite3",
    "NAME": "/data/db.sqlite3",
}}

# ── Cache — no Redis ─────────────────────────────────────────────────────────
CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}

# ── Celery — run tasks inline ─────────────────────────────────────────────────
CELERY_TASK_ALWAYS_EAGER = True
CELERY_TASK_EAGER_PROPAGATES = True

# ── Static files via WhiteNoise ──────────────────────────────────────────────
MIDDLEWARE = [m for m in MIDDLEWARE
              if m != "django.middleware.security.SecurityMiddleware"]
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
] + MIDDLEWARE
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"},
}

# ── Media uploads to the same volume ─────────────────────────────────────────
MEDIA_ROOT = "/data/media"
MEDIA_URL = "/media/"

# ── CORS — allow the deployed frontend ───────────────────────────────────────
CORS_ALLOWED_ORIGINS = [
    o for o in os.environ.get("CORS_ALLOWED_ORIGINS", "").split(",") if o
] or ["https://sitesafe.fly.dev"]
CORS_ALLOW_CREDENTIALS = True

# ── Security ─────────────────────────────────────────────────────────────────
ALLOWED_HOSTS = os.environ.get("DJANGO_ALLOWED_HOSTS", "*").split(",")
CSRF_TRUSTED_ORIGINS = [
    f"https://{h}" for h in ALLOWED_HOSTS if h and h != "*"
]
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
