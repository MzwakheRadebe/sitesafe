from rest_framework.routers import DefaultRouter
from .views import NotificationRuleViewSet

router = DefaultRouter()
router.register("rules", NotificationRuleViewSet, basename="notification-rule")
urlpatterns = router.urls
