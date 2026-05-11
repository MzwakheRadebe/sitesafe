from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register("team", views.TeamUserViewSet, basename="team-user")

urlpatterns = [
    path("register/", views.register),
    path("me/", views.me),
    path("", include(router.urls)),
]
