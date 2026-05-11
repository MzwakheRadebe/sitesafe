"""
Seed a demo tenant + user + a handful of workers/sites/permits so the
frontend has something to render against the real API.
"""
from datetime import date, timedelta
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model

from apps.tenants.models import Tenant
from apps.accounts.models import Role
from apps.workers.models import Worker
from apps.sites.models import Site, SiteAssignment, SiteInduction
from apps.permits.models import Permit
from apps.documents.models import DocumentType, WorkerDocument, CompanyDocument


class Command(BaseCommand):
    help = "Create demo@sitesafe.local / demo1234demo + Acme tenant fixtures."

    def handle(self, *args, **opts):
        User = get_user_model()
        tenant, _ = Tenant.objects.get_or_create(
            name="Acme Industrial",
            defaults={"type": Tenant.Type.SUBBIE, "plan_tier": Tenant.Plan.SMALL},
        )

        user, created = User.objects.get_or_create(
            email="demo@sitesafe.local",
            defaults={"full_name": "Demo Officer", "tenant": tenant,
                      "roles": [Role.COMPANY_ADMIN, Role.SAFETY_OFFICER],
                      "is_staff": True, "is_superuser": True},
        )
        if created:
            user.set_password("demo1234demo")
            user.save()
            self.stdout.write(self.style.SUCCESS("Created demo@sitesafe.local / demo1234demo"))
        elif not user.is_superuser:
            # Idempotent fix for existing demo users
            user.is_staff = True
            user.is_superuser = True
            user.save(update_fields=["is_staff", "is_superuser"])
            self.stdout.write(self.style.SUCCESS("Promoted demo user to superuser."))

        # Per-role demo users — same password as main demo so the login dropdown
        # can swap roles in one click. Each user lives in the SAME Acme tenant
        # so all roles share the demo data.
        demo_seed = [
            ("admin@sitesafe.local",      "Aaliyah Adams (Admin)",       [Role.COMPANY_ADMIN]),
            ("officer@sitesafe.local",    "Olwethu Officer (Safety)",    [Role.SAFETY_OFFICER]),
            ("manager@sitesafe.local",    "Mandla Manager (Site)",       [Role.SITE_MANAGER]),
            ("rep@sitesafe.local",        "Refilwe Rep (Site)",          [Role.SITE_REP]),
            ("supervisor@sitesafe.local", "Sello Supervisor",            [Role.SUPERVISOR]),
        ]
        for email, name, roles in demo_seed:
            u, was_created = User.objects.get_or_create(
                email=email,
                defaults={"full_name": name, "tenant": tenant, "roles": roles},
            )
            if was_created:
                u.set_password("demo1234demo")
                u.save()
                self.stdout.write(self.style.SUCCESS(f"Created {email}"))
            else:
                # Idempotent — keep tenant + roles in sync if seed re-runs
                changed = []
                if u.tenant_id != tenant.id: u.tenant = tenant; changed.append("tenant")
                if u.roles != roles:         u.roles = roles;  changed.append("roles")
                if changed: u.save(update_fields=changed)

        # Workers
        names = [
            ("EK1023", "Jabulani Mokoena",      "Boilermaker"),
            ("EK1041", "Sipho Nkosi",           "Rigger"),
            ("EK1058", "Thabo Dlamini",         "Welder"),
            ("EK1077", "Brendan Smith",         "Foreman"),
            ("EK1085", "Kavi Naidoo",           "Electrician"),
            ("EK1102", "Pieter van der Merwe",  "Site Supervisor"),
        ]
        workers = []
        for clock, name, title in names:
            w, created = Worker.objects.get_or_create(
                tenant=tenant, clock_no=clock,
                defaults={"full_name": name, "job_title": title},
            )
            # Idempotent rename — if the seed used to write initials, fix the name.
            if not created and (w.full_name != name or w.job_title != title):
                w.full_name = name
                w.job_title = title
                w.save(update_fields=["full_name", "job_title"])
            workers.append(w)

        # Sites — Eskom-only focus per product direction.
        # Migrate any historical non-Eskom seed entries to the current Eskom set.
        SITE_RENAMES = {"Sasol Secunda": "Eskom Duvha Power Station"}
        for old, new in SITE_RENAMES.items():
            Site.objects.filter(tenant=tenant, name=old).update(name=new)

        site_data = [("Eskom Kendal Power Station", "Mpumalanga"),
                     ("Eskom Kriel Power Station",  "Mpumalanga"),
                     ("Eskom Duvha Power Station",  "Mpumalanga")]
        sites = []
        for nm, region in site_data:
            s, _ = Site.objects.get_or_create(tenant=tenant, name=nm,
                                              defaults={"region": region})
            sites.append(s)

        # Document types — heights expired & medical due
        heights = DocumentType.objects.filter(code="working_at_heights").first()
        medical = DocumentType.objects.filter(code="medical_annexure3").first()
        bee = DocumentType.objects.filter(code="bee_certificate").first()

        today = date.today()
        if heights:
            WorkerDocument.objects.get_or_create(
                tenant=tenant, worker=workers[0], document_type=heights,
                defaults={"file_url": "s3://demo/heights.pdf", "file_hash": "x" * 64,
                          "original_filename": "heights.pdf",
                          "issued_date": today - timedelta(days=400),
                          "expiry_date": today - timedelta(days=4),
                          "status": WorkerDocument.Status.APPROVED})
        if medical:
            WorkerDocument.objects.get_or_create(
                tenant=tenant, worker=workers[1], document_type=medical,
                defaults={"file_url": "s3://demo/med.pdf", "file_hash": "y" * 64,
                          "original_filename": "med.pdf",
                          "issued_date": today - timedelta(days=350),
                          "expiry_date": today + timedelta(days=12),
                          "status": WorkerDocument.Status.APPROVED})
        if bee:
            CompanyDocument.objects.get_or_create(
                tenant=tenant, document_type=bee,
                defaults={"file_url": "s3://demo/bee.pdf", "file_hash": "b" * 64,
                          "original_filename": "bee.pdf",
                          "issued_date": today - timedelta(days=342),
                          "expiry_date": today + timedelta(days=23),
                          "status": CompanyDocument.Status.APPROVED})

        # Site induction at Kendal for Mokoena (already past — adds another red row)
        SiteInduction.objects.get_or_create(
            tenant=tenant, worker=workers[0], site=sites[0],
            defaults={"completed_date": today - timedelta(days=200),
                      "expiry_date": today + timedelta(days=60)})

        # A live + soon-expiring permit. Only create if none exist —
        # this avoids MultipleObjectsReturned when a user has already raised
        # permits through the UI.
        if not Permit.objects.filter(
            tenant=tenant, site=sites[0], permit_type="Hot Work"
        ).exists():
            Permit.objects.create(
                tenant=tenant, site=sites[0], permit_type="Hot Work",
                valid_from=today - timedelta(days=10),
                valid_to=today + timedelta(days=3),
                status=Permit.Status.APPROVED,
                raised_by=user,
            )

        self.stdout.write(self.style.SUCCESS("Demo seed complete."))
