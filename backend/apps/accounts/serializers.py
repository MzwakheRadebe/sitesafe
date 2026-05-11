from rest_framework import serializers
from .models import User, Role


# Roles a Company Admin is allowed to assign (super_admin & worker excluded —
# super_admin is platform-staff only; worker isn't a login role).
ASSIGNABLE_ROLES = [
    Role.COMPANY_ADMIN, Role.SAFETY_OFFICER, Role.SITE_MANAGER, Role.SITE_REP,
    Role.SUPERVISOR, Role.PRINCIPAL_VIEWER, Role.AUDITOR,
]


class UserSerializer(serializers.ModelSerializer):
    last_login_at = serializers.DateTimeField(source="last_login", read_only=True)
    is_disabled   = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "email", "full_name", "mobile", "roles",
                  "notification_prefs", "mfa_enabled", "tenant",
                  "is_active", "is_disabled", "last_login_at", "date_joined"]
        read_only_fields = ["id", "tenant", "mfa_enabled", "last_login_at", "date_joined"]

    def get_is_disabled(self, obj):
        return not obj.is_active


class RegisterSerializer(serializers.Serializer):
    """Tenant signup — creates Tenant + Company Admin in one shot."""
    company_name = serializers.CharField(max_length=200)
    full_name = serializers.CharField(max_length=200)
    email = serializers.EmailField()
    password = serializers.CharField(min_length=12, write_only=True)

    def create(self, validated):
        from apps.tenants.models import Tenant
        tenant = Tenant.objects.create(name=validated["company_name"])
        return User.objects.create_user(
            email=validated["email"],
            password=validated["password"],
            full_name=validated["full_name"],
            tenant=tenant,
            roles=[Role.COMPANY_ADMIN],
        )


class TeamUserCreateSerializer(serializers.Serializer):
    """Company Admin invites a colleague into THEIR tenant."""
    email     = serializers.EmailField()
    full_name = serializers.CharField(max_length=200)
    roles     = serializers.ListField(
        child=serializers.ChoiceField(choices=[(r, r) for r in ASSIGNABLE_ROLES]),
        min_length=1,
    )
    password  = serializers.CharField(min_length=12, write_only=True)

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("A user with that email already exists.")
        return value

    def create(self, validated):
        request = self.context["request"]
        return User.objects.create_user(
            email=validated["email"],
            password=validated["password"],
            full_name=validated["full_name"],
            tenant=request.user.tenant,
            roles=validated["roles"],
        )


class TeamUserUpdateSerializer(serializers.Serializer):
    """Update a teammate's roles or active flag (Company Admin only)."""
    roles     = serializers.ListField(
        child=serializers.ChoiceField(choices=[(r, r) for r in ASSIGNABLE_ROLES]),
        required=False,
        min_length=1,
    )
    is_active = serializers.BooleanField(required=False)
    full_name = serializers.CharField(max_length=200, required=False)
    mobile    = serializers.CharField(max_length=20, required=False, allow_blank=True)
