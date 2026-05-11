"""
User model — extended AbstractUser with tenant + role.
Roles per guide §3. JSONField (instead of Postgres ArrayField) so the same
model runs on SQLite for dev and Postgres in prod.
"""
import uuid
from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models


class Role(models.TextChoices):
    SUPER_ADMIN = "super_admin"
    COMPANY_ADMIN = "company_admin"
    SAFETY_OFFICER = "safety_officer"
    SITE_MANAGER = "site_manager"   # Office role — owns site logistics + permits
    SITE_REP = "site_rep"           # Office role — on-site representative
    SUPERVISOR = "supervisor"       # Field supervisor — limited access (permits only)
    PRINCIPAL_VIEWER = "principal_viewer"
    AUDITOR = "auditor"
    WORKER = "worker"               # Subject record — never logs in


class UserManager(BaseUserManager):
    use_in_migrations = True

    def _create(self, email, password, **extra):
        if not email:
            raise ValueError("email required")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email, password=None, **extra):
        extra.setdefault("is_staff", False)
        extra.setdefault("is_superuser", False)
        return self._create(email, password, **extra)

    def create_superuser(self, email, password, **extra):
        extra.setdefault("is_staff", True)
        extra.setdefault("is_superuser", True)
        extra.setdefault("roles", [Role.SUPER_ADMIN])
        return self._create(email, password, **extra)


class User(AbstractUser):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    username = None
    email = models.EmailField(unique=True)
    tenant = models.ForeignKey("tenants.Tenant", null=True, blank=True,
                               on_delete=models.CASCADE, related_name="users")
    full_name = models.CharField(max_length=200)
    mobile = models.CharField(max_length=20, blank=True)
    roles = models.JSONField(default=list, blank=True)
    notification_prefs = models.JSONField(default=dict, blank=True)
    mfa_enabled = models.BooleanField(default=False)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["full_name"]
    objects = UserManager()

    class Meta:
        indexes = [models.Index(fields=["tenant", "email"])]

    def has_role(self, role: str) -> bool:
        return role in (self.roles or [])
