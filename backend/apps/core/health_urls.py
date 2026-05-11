from django.http import JsonResponse
from django.urls import path
from django.db import connection


def health(_):
    with connection.cursor() as cur:
        cur.execute("SELECT 1")
    return JsonResponse({"status": "ok"})


urlpatterns = [path("", health)]
