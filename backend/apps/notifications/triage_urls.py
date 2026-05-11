from django.urls import path
from .views import triage, snooze, unsnooze

urlpatterns = [
    path("", triage),
    path("snooze/", snooze),
    path("snooze/delete/", unsnooze),
]
