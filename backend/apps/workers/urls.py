from rest_framework.routers import DefaultRouter
from .views import WorkerViewSet

router = DefaultRouter()
router.register("", WorkerViewSet, basename="worker")
urlpatterns = router.urls
