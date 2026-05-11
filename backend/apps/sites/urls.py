from rest_framework.routers import DefaultRouter
from .views import SiteViewSet, SiteAssignmentViewSet, SiteInductionViewSet

router = DefaultRouter()
router.register("assignments", SiteAssignmentViewSet, basename="site-assignment")
router.register("inductions", SiteInductionViewSet, basename="site-induction")
router.register("", SiteViewSet, basename="site")
urlpatterns = router.urls
