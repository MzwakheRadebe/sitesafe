"""
Deployment readiness engine — the killer feature from guide §6 Flow 3.

Given (worker_ids, site_id, start_date, end_date) returns a per-worker decision
of green | amber | red plus reasons.

Optimised for batch use: single pass over the workers table with prefetches,
no N+1 against documents or inductions.
"""
from dataclasses import dataclass, field
from datetime import date
from typing import Iterable

from django.db.models import Prefetch, Q

from apps.workers.models import Worker
from apps.documents.models import WorkerDocument
from .models import SiteInduction, Site


REQUIRED_BY_JOB_TITLE = {
    # Defaults; tenants override these in Settings (Phase 2).
    # Trades — site-floor work, full PPE/cert stack
    "boilermaker":      ["medical_annexure3", "working_at_heights", "hot_work", "fire_watcher"],
    "welder":           ["medical_annexure3", "working_at_heights", "hot_work"],
    "rigger":           ["medical_annexure3", "working_at_heights", "rigger"],
    "electrician":      ["medical_annexure3", "working_at_heights"],
    "fitter":           ["medical_annexure3", "working_at_heights"],
    "driver":           ["medical_annexure3"],
    # Support
    "assistant":        ["medical_annexure3"],
    "cleaner":          ["medical_annexure3"],
    "general worker":   ["medical_annexure3"],
    # Frontline supervision — typically also on the floor
    "foreman":          ["medical_annexure3", "working_at_heights"],
    "supervisor":       ["medical_annexure3"],
    "site supervisor":  ["medical_annexure3"],
    # Management — desk-leaning, but still need a base medical
    "rep":              ["medical_annexure3"],
    "rp":               ["medical_annexure3"],
    "site manager":     ["medical_annexure3"],
    "safety officer":   ["medical_annexure3", "first_aid"],
    "safety manager":   ["medical_annexure3", "first_aid"],
    # Catch-all for anything not listed
    "default":          ["medical_annexure3"],
}


@dataclass
class WorkerVerdict:
    worker_id: str
    full_name: str
    decision: str       # green | amber | red
    reasons: list = field(default_factory=list)


def check(workers: Iterable[Worker], site: Site, start: date, end: date) -> list[WorkerVerdict]:
    worker_ids = [w.id for w in workers]

    inductions = {
        si.worker_id: si for si in SiteInduction.objects
        .filter(site=site, worker_id__in=worker_ids)
        .order_by("-expiry_date")
    }
    docs_by_worker: dict = {}
    for d in WorkerDocument.objects.filter(
        worker_id__in=worker_ids, status=WorkerDocument.Status.APPROVED
    ).select_related("document_type"):
        docs_by_worker.setdefault(d.worker_id, []).append(d)

    verdicts = []
    for w in workers:
        v = WorkerVerdict(worker_id=str(w.id), full_name=w.full_name, decision="green")

        induction = inductions.get(w.id)
        if not induction or induction.expiry_date < end:
            v.decision = "red"
            v.reasons.append(
                "No valid site induction for the deployment window"
                if not induction else
                f"Site induction expires {induction.expiry_date.isoformat()} — before {end.isoformat()}"
            )

        required_codes = REQUIRED_BY_JOB_TITLE.get(
            (w.job_title or "").lower(), REQUIRED_BY_JOB_TITLE["default"])
        held = {d.document_type.code: d for d in docs_by_worker.get(w.id, [])}

        for code in required_codes:
            doc = held.get(code)
            if not doc or not doc.expiry_date:
                v.decision = "red"
                v.reasons.append(f"Missing or undated: {code}")
                continue
            if doc.expiry_date < start:
                v.decision = "red"
                v.reasons.append(f"{code} expired {doc.expiry_date.isoformat()}")
            elif doc.expiry_date < end:
                if v.decision != "red":
                    v.decision = "amber"
                v.reasons.append(
                    f"{code} expires {doc.expiry_date.isoformat()} mid-deployment"
                )

        verdicts.append(v)
    return verdicts
