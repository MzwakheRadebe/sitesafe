# ── SiteSafe backend: production image for Fly.io ─────────────────────────────
FROM python:3.12-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PORT=8000 \
    DJANGO_SETTINGS_MODULE=sitesafe.settings_fly

# System deps (WeasyPrint + psycopg)
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential libpq-dev libpango-1.0-0 libpangoft2-1.0-0 libcairo2 \
    libjpeg62-turbo libgdk-pixbuf-2.0-0 shared-mime-info curl \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Collect static at build time (no DB needed for collectstatic)
RUN DJANGO_SECRET_KEY=build \
    DATABASE_URL=sqlite:///tmp.db \
    REDIS_URL=memory:// \
    CELERY_BROKER_URL=memory:// \
    DJANGO_ALLOWED_HOSTS=* \
    python manage.py collectstatic --noinput || true

EXPOSE 8000

# Run migrations then start gunicorn
CMD ["sh", "-c", "python manage.py migrate --noinput && gunicorn sitesafe.wsgi:application --bind 0.0.0.0:8000 --workers 2 --timeout 60"]
