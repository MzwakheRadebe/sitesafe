import django.db.models.deletion
import uuid
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("notifications", "0001_initial"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("tenants", "0001_initial"),
    ]

    operations = [
        migrations.CreateModel(
            name="TriageSnooze",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("kind", models.CharField(max_length=30)),
                ("item_id", models.CharField(max_length=40)),
                ("snoozed_until", models.DateField()),
                ("snoozed_by", models.ForeignKey(
                    null=True, on_delete=django.db.models.deletion.SET_NULL,
                    related_name="triage_snoozes", to=settings.AUTH_USER_MODEL,
                )),
                ("tenant", models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name="triagesnooze_set", to="tenants.tenant",
                )),
            ],
            options={"constraints": [
                models.UniqueConstraint(fields=["tenant", "kind", "item_id"], name="uniq_triage_snooze"),
            ]},
        ),
        migrations.AddIndex(
            model_name="triagesnooze",
            index=models.Index(fields=["tenant", "kind", "item_id"], name="notif_tsnooze_idx"),
        ),
    ]
