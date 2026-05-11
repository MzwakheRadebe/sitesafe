"""
Local dev settings — SQLite, no Redis, no OTP/axes, eager Celery.
Use:  set DJANGO_SETTINGS_MODULE=sitesafe.settings_dev
"""
import os

# Provide minimal env so settings.py imports cleanly
os.environ.setdefault("DJANGO_SECRET_KEY", "dev-only-not-for-prod-" + "x" * 30)
os.environ.setdefault("DJANGO_DEBUG", "1")
os.environ.setdefault("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1")
os.environ.setdefault("DATABASE_URL", "sqlite:///db.sqlite3")
os.environ.setdefault("REDIS_URL", "memory://")
os.environ.setdefault("CELERY_BROKER_URL", "memory://")

from .settings import *  # noqa: E402,F401,F403

# Override the heavy bits
INSTALLED_APPS = [a for a in INSTALLED_APPS if a not in {
    "django_otp", "django_otp.plugins.otp_totp", "axes",
}]
MIDDLEWARE = [m for m in MIDDLEWARE if m not in {
    "django_otp.middleware.OTPMiddleware",
    "axes.middleware.AxesMiddleware",
}]
AUTHENTICATION_BACKENDS = ["django.contrib.auth.backends.ModelBackend"]

DATABASES = {"default": {
    "ENGINE": "django.db.backends.sqlite3",
    "NAME": "db.sqlite3",
}}

CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}

# Run Celery tasks inline so we don't need Redis
CELERY_TASK_ALWAYS_EAGER = True
CELERY_TASK_EAGER_PROPAGATES = True

# argon2 needs `argon2-cffi` which we skipped — fall back to default hashers
PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.PBKDF2PasswordHasher",
]

CORS_ALLOW_ALL_ORIGINS = True
