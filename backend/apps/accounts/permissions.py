"""RBAC building blocks. List-membership check works with JSONField."""
from rest_framework.permissions import BasePermission
from .models import Role


def role_required(*roles):
    class _Perm(BasePermission):
        def has_permission(self, request, view):
            if not request.user.is_authenticated:
                return False
            user_roles = request.user.roles or []
            return any(r in user_roles for r in roles) or request.user.is_superuser
    return _Perm


# Site Manager gets the SAME access as Company Admin — they manage the team
# and have full authority over their company's compliance.
IsCompanyAdmin = role_required(Role.COMPANY_ADMIN, Role.SITE_MANAGER)
# Site Rep gets same access as Safety Officer — office staff doing day-to-day work.
IsSafetyStaff = role_required(
    Role.COMPANY_ADMIN, Role.SITE_MANAGER, Role.SAFETY_OFFICER, Role.SITE_REP,
)
CanRaisePermits = role_required(
    Role.COMPANY_ADMIN, Role.SITE_MANAGER, Role.SAFETY_OFFICER, Role.SITE_REP, Role.SUPERVISOR,
)
CanApprovePermits = role_required(
    Role.COMPANY_ADMIN, Role.SITE_MANAGER, Role.SAFETY_OFFICER, Role.SITE_REP,
)
