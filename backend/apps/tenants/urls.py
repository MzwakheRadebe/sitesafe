from django.urls import path
from .views import CurrentTenantViewSet

urlpatterns = [
    path("me/", CurrentTenantViewSet.as_view({"get": "retrieve", "patch": "partial_update"})),
]
