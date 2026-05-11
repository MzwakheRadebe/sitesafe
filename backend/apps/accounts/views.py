from rest_framework import status, viewsets
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from .models import User
from .permissions import IsCompanyAdmin
from .serializers import (
    RegisterSerializer, UserSerializer,
    TeamUserCreateSerializer, TeamUserUpdateSerializer,
)


@api_view(["POST"])
@permission_classes([AllowAny])
def register(request):
    s = RegisterSerializer(data=request.data)
    s.is_valid(raise_exception=True)
    user = s.save()
    refresh = RefreshToken.for_user(user)
    return Response({
        "user": UserSerializer(user).data,
        "access": str(refresh.access_token),
        "refresh": str(refresh),
    }, status=status.HTTP_201_CREATED)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def me(request):
    return Response(UserSerializer(request.user).data)


class TeamUserViewSet(viewsets.ViewSet):
    """
    Tenant-scoped user management. Only Company Admin can list/create/update.
    All operations are scoped to request.user.tenant — never crosses tenants.

    /api/auth/team/                GET  list, POST create
    /api/auth/team/{id}/           GET, PATCH (roles/full_name/is_active), DELETE (disable)
    /api/auth/team/{id}/reset_password/  POST  set new password (admin-side reset)
    """
    permission_classes = [IsCompanyAdmin]

    def _qs(self, request):
        return User.objects.filter(tenant=request.user.tenant).order_by("full_name")

    def list(self, request):
        users = self._qs(request)
        return Response([UserSerializer(u).data for u in users])

    def create(self, request):
        s = TeamUserCreateSerializer(data=request.data, context={"request": request})
        s.is_valid(raise_exception=True)
        user = s.save()
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)

    def retrieve(self, request, pk=None):
        user = self._qs(request).filter(id=pk).first()
        if not user: return Response({"error": "not found"}, status=404)
        return Response(UserSerializer(user).data)

    def partial_update(self, request, pk=None):
        user = self._qs(request).filter(id=pk).first()
        if not user: return Response({"error": "not found"}, status=404)

        s = TeamUserUpdateSerializer(data=request.data, partial=True)
        s.is_valid(raise_exception=True)
        v = s.validated_data

        # Safeguard: don't let the last admin-level user demote/disable themselves.
        # Admin-level = company_admin OR site_manager (both are admins).
        ADMIN_ROLES = {"company_admin", "site_manager"}
        is_self_demote = (user.id == request.user.id and "roles" in v
                          and not ADMIN_ROLES.intersection(v["roles"]))
        is_self_disable = (user.id == request.user.id and v.get("is_active") is False)
        if is_self_demote or is_self_disable:
            other_admins = sum(
                1 for u in self._qs(request).exclude(id=user.id).filter(is_active=True)
                if ADMIN_ROLES.intersection(u.roles or [])
            )
            if other_admins == 0:
                return Response(
                    {"error": "You're the only active admin (Company Admin or Site Manager). "
                              "Promote another user first."},
                    status=400)

        for field in ["roles", "full_name", "mobile", "is_active"]:
            if field in v: setattr(user, field, v[field])
        user.save()
        return Response(UserSerializer(user).data)

    def destroy(self, request, pk=None):
        """Soft-delete = disable. We never hard-delete users (audit trail integrity)."""
        user = self._qs(request).filter(id=pk).first()
        if not user: return Response({"error": "not found"}, status=404)
        if user.id == request.user.id:
            return Response({"error": "You can't disable your own account."}, status=400)
        user.is_active = False
        user.save(update_fields=["is_active"])
        return Response(UserSerializer(user).data)

    @action(detail=True, methods=["post"], url_path="reset_password")
    def reset_password(self, request, pk=None):
        user = self._qs(request).filter(id=pk).first()
        if not user: return Response({"error": "not found"}, status=404)
        new_pw = request.data.get("password", "")
        if len(new_pw) < 12:
            return Response({"error": "Password must be at least 12 characters."}, status=400)
        user.set_password(new_pw)
        user.save(update_fields=["password"])
        return Response({"ok": True})
