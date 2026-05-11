from django.core.management.base import BaseCommand
from apps.documents.models import DocumentType

SEED = [
    # (code, name, scope, validity_months, lead_days, legally_required)
    ("medical_annexure3", "Medical (Annexure 3)", "worker", 12, [30, 14, 7], True),
    ("working_at_heights", "Working at Heights", "worker", 12, [30, 14, 7], True),
    ("first_aid", "First Aid Level 1", "worker", 24, [60, 30, 14], False),
    ("blasting_ticket", "Blasting Ticket", "worker", 12, [30, 14, 7], True),
    ("forklift", "Forklift Licence", "worker", 24, [60, 30, 14], False),
    ("rigger", "Rigger Certification", "worker", 12, [30, 14, 7], False),
    ("hot_work", "Hot Work Permit Training", "worker", 12, [30, 14, 7], False),
    ("fire_watcher", "Fire Watcher", "worker", 12, [30, 14, 7], False),
    ("site_induction", "Site Induction", "worker_site", 6, [21, 7], True),
    ("bee_certificate", "BEE Certificate", "company", 12, [60, 30, 14], False),
    ("tax_clearance", "Tax Clearance Pin", "company", 12, [30, 14, 7], True),
    ("coida", "COIDA Letter of Good Standing", "company", 12, [30, 14, 7], True),
    ("public_liability", "Public Liability Insurance", "company", 12, [60, 30, 14], True),
    ("section_372", "Section 37(2) Mandatary", "company", None, [60, 30], True),
]


class Command(BaseCommand):
    help = "Pre-seed the SA-relevant document type catalogue."

    def handle(self, *args, **opts):
        for code, name, scope, mo, leads, legal in SEED:
            DocumentType.objects.update_or_create(
                code=code,
                defaults=dict(name=name, scope=scope, default_validity_months=mo,
                              default_lead_days=leads, is_legally_required=legal),
            )
        self.stdout.write(self.style.SUCCESS(f"Seeded {len(SEED)} document types."))
