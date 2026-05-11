from django.urls import path
from . import views

urlpatterns = [
    path("hse-file/", views.export_hse_file),
    path("expiry-forecast/", views.expiry_forecast),
    path("worker/<uuid:worker_id>/certificate/", views.worker_certificate),
]
