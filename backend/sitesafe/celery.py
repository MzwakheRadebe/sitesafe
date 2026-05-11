import os
from celery import Celery
from celery.schedules import crontab

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "sitesafe.settings")

app = Celery("sitesafe")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()

# Nightly expiry scan @ 04:00 SAST — guide §13 Flow 8
app.conf.beat_schedule = {
    "nightly-expiry-scan": {
        "task": "apps.notifications.tasks.scan_expiries",
        "schedule": crontab(hour=4, minute=0),
    },
    "weekly-monday-digest": {
        "task": "apps.notifications.tasks.weekly_digest",
        "schedule": crontab(hour=7, minute=0, day_of_week="mon"),
    },
}
