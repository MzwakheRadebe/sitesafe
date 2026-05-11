"""
Tenant-isolation guard. RLS is the last line of defence; if these tests pass
locally then the schema is producing the same effect as the policies in prod.
"""
import pytest
from django.db import connection
from apps.tenants.models import Tenant
from apps.workers.models import Worker


@pytest.fixture
def two_tenants(db):
    a = Tenant.objects.create(name="Acme")
    b = Tenant.objects.create(name="Beta")
    Worker.objects.create(tenant=a, clock_no="A1", full_name="Alice A")
    Worker.objects.create(tenant=b, clock_no="B1", full_name="Bob B")
    return a, b


def _set_tenant(t_id):
    with connection.cursor() as c:
        c.execute("SELECT set_config('app.current_tenant', %s, false)", [str(t_id)])


def test_rls_blocks_cross_tenant_reads(two_tenants):
    a, b = two_tenants
    _set_tenant(a.id)
    names = list(Worker.objects.values_list("full_name", flat=True))
    assert names == ["Alice A"], "RLS leaked across tenants"

    _set_tenant(b.id)
    names = list(Worker.objects.values_list("full_name", flat=True))
    assert names == ["Bob B"]


def test_unset_tenant_returns_nothing(two_tenants):
    _set_tenant("")  # no tenant context
    assert Worker.objects.count() == 0
