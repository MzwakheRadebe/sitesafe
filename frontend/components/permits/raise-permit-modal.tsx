"use client";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";

import { api, ApiError } from "@/lib/api";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/lib/toast-store";

interface Site { id: string; name: string; }
interface Worker { id: string; full_name: string; clock_no: string; job_title: string; }

interface EligibilityFailure {
  worker_id: string;
  full_name: string;
  decision: "red" | "amber" | "green";
  reasons: string[];
}

const PERMIT_TYPES = [
  "Hot Work", "Confined Space", "Working at Heights",
  "Excavation", "Electrical Isolation", "Lifting Operation",
];

function plusDays(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function RaisePermitModal({ sites, onClose, onCreated }: {
  sites: Site[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const [siteId, setSiteId]               = useState("");
  const [permitType, setPermitType]       = useState("Hot Work");
  const [scope, setScope]                 = useState("");
  const [validFrom, setValidFrom]         = useState(plusDays(1));
  const [validTo, setValidTo]             = useState(plusDays(7));
  const [eskomRef, setEskomRef]           = useState("");
  const [selectedWorkers, setSelected]    = useState<Set<string>>(new Set());
  const [blockingFailures, setBlocking]   = useState<EligibilityFailure[] | null>(null);

  const { data: workersResp } = useQuery<{ results: Worker[] }>({
    queryKey: ["workers", "active"],
    queryFn: () => api("/workers/?status=active"),
  });
  const workers = workersResp?.results ?? [];

  function toggle(id: string) {
    const next = new Set(selectedWorkers);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  }

  const create = useMutation({
    mutationFn: () => api("/permits/", {
      method: "POST",
      body: JSON.stringify({
        site: siteId,
        permit_type: permitType,
        scope,
        valid_from: validFrom,
        valid_to: validTo,
        eskom_reference_no: eskomRef,
        workers: [...selectedWorkers],
      }),
    }),
    onSuccess: () => {
      toast.success("Permit raised", "It's now waiting for site rep approval.");
      onCreated();
    },
    onError: (e: any) => {
      // The backend returns 409 with { permit, eligibility_failures } when workers don't qualify
      if (e instanceof ApiError && e.status === 409 && e.body?.eligibility_failures) {
        setBlocking(e.body.eligibility_failures as EligibilityFailure[]);
        toast.warning("Permit blocked by eligibility check",
                      "Some workers don't meet the requirements — see modal.");
      } else {
        toast.error("Couldn't raise permit", e?.message ?? "Try again.");
      }
    },
  });

  const canSubmit = siteId && permitType && validFrom && validTo && selectedWorkers.size > 0;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4 overflow-y-auto"
         onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <Card className="w-full max-w-2xl my-8">
        <CardHeader><h3 className="font-semibold">Raise permit</h3></CardHeader>
        <CardBody className="space-y-4">
          {blockingFailures && (
            <div className="rounded-md border border-red-200 bg-red-50 p-3">
              <div className="flex items-center gap-2 text-red-800 font-semibold text-sm">
                <AlertTriangle className="h-4 w-4" /> Eligibility check failed
              </div>
              <p className="text-xs text-red-700 mt-1">
                The permit is saved as a draft. Fix these issues and resubmit:
              </p>
              <ul className="mt-2 space-y-1.5">
                {blockingFailures.map(f => (
                  <li key={f.worker_id} className="text-xs">
                    <span className="font-medium text-red-800">{f.full_name}</span>
                    <ul className="list-disc list-inside ml-2 text-red-700">
                      {f.reasons.map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  </li>
                ))}
              </ul>
              <button onClick={() => setBlocking(null)}
                      className="mt-2 text-xs text-red-700 underline">
                Dismiss and edit form
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-gray-600">Site</span>
              <select value={siteId} onChange={e => setSiteId(e.target.value)}
                      className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm">
                <option value="">— Select —</option>
                {sites.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-gray-600">Permit type</span>
              <select value={permitType} onChange={e => setPermitType(e.target.value)}
                      className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm">
                {PERMIT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-gray-600">Valid from</span>
              <Input type="date" value={validFrom} onChange={e => setValidFrom(e.target.value)} className="mt-1 w-full" />
            </label>
            <label className="block">
              <span className="text-xs text-gray-600">Valid to</span>
              <Input type="date" value={validTo} onChange={e => setValidTo(e.target.value)} className="mt-1 w-full" />
            </label>
          </div>

          <label className="block">
            <span className="text-xs text-gray-600">Eskom / principal reference no.</span>
            <Input value={eskomRef} onChange={e => setEskomRef(e.target.value)} placeholder="e.g. KEN-2026-0432" className="mt-1 w-full" />
          </label>

          <label className="block">
            <span className="text-xs text-gray-600">Scope of work</span>
            <textarea value={scope} onChange={e => setScope(e.target.value)} rows={2}
                      placeholder="Describe the task, location, equipment…"
                      className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm" />
          </label>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-gray-600">
                Workers ({selectedWorkers.size} of {workers.length} selected)
              </span>
              <button type="button"
                      onClick={() => setSelected(selectedWorkers.size === workers.length
                        ? new Set() : new Set(workers.map(w => w.id)))}
                      className="text-xs text-blue-600 hover:underline">
                {selectedWorkers.size === workers.length ? "Clear" : "Select all"}
              </button>
            </div>
            <div className="max-h-48 overflow-y-auto rounded-md border border-gray-200 divide-y divide-gray-100">
              {workers.length === 0 && (
                <p className="text-sm text-gray-500 p-3">No active workers.</p>
              )}
              {workers.map(w => (
                <label key={w.id} className="flex items-center gap-2 px-3 py-2 cursor-pointer hover:bg-gray-50">
                  <input type="checkbox" checked={selectedWorkers.has(w.id)}
                         onChange={() => toggle(w.id)}
                         className="h-4 w-4 rounded border-gray-300" />
                  <span className="text-sm">{w.full_name}</span>
                  <span className="text-xs text-gray-500 ml-auto">
                    {w.clock_no} · {w.job_title || "—"}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button onClick={() => create.mutate()} disabled={!canSubmit || create.isPending}>
              {create.isPending ? "Submitting…" : "Submit for approval"}
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
