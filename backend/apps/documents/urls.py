from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import (DocumentTypeViewSet, WorkerDocumentViewSet,
                    CompanyDocumentViewSet, presign_upload)

router = DefaultRouter()
router.register("types", DocumentTypeViewSet, basename="doctype")
router.register("worker", WorkerDocumentViewSet, basename="wdoc")
router.register("company", CompanyDocumentViewSet, basename="cdoc")

urlpatterns = router.urls + [path("presign/", presign_upload)]
