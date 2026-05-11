"use client";
/**
 * Deployment readiness — guide §6 Flow 3.
 *
 * "Can I send these N workers to this site for these dates?"
 * Returns green/amber/red per worker with reasons.
 *
 * Backend logic: backend/apps/sites/eligibility.py
 * Backend endpoint: POST /api/sites/{id}/readiness/
 */
import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react";

import { api } from "@/lib/api";
import { qk } from "@/lib/queries";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface Worker {
  id: string;
  full_name: string;
  clock_no: string;
  job_title: string;
  status: string;
}
interface Verdict {
  worker_id: string;
  full_name: string;
  decision: "green" | "amber" | "red";
  reasons: string[];
}
interface Site {
  id: string;
  name: string;
  region: string;
}

function plusDays(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

const decisionStyles: Record<Verdict["decision"], { bar: string; chip: string; icon: any; label: string }> = {
  green: { bar: "border-l-emerald-500",  chip: "bg-emerald-50 text-emerald-700",  icon: CheckCircle2,  label: "Cleared" },
  amber: { bar: "border-l-amber-500",    chip: "bg-amber-50 text-amber-700",      icon: AlertTriangle, label: "Warnings" },
  red:   { bar: "border-l-red-500",      chip: "bg-red-50 text-red-700",          icon: XCircle,       label: "Blocked" },
};

export default function ReadinessPage() {
  const params = useParams<{ id: string }>();
  const siteId = params.id;

  const [start, setStart] = useState(plusDays(7));
  const [end,   setEnd]   = useState(plusDays(21));
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [results, setResults]   = useState<Verdict[] | null>(null);

  const { data: site } = useQuery<Site>({
    queryKey: ["site", siteId],
    queryFn: () => api(`/sites/${siteId}/`),
  });

  const { data: workersResp, isLoading: loadingWorkers } = useQuery<{ results: Worker[] }>({
    queryKey: qk.workers("active"),
    queryFn: () => api("/workers/?status=active"),
  });

  const workers = workersResp?.results ?? [];

  const check = useMutation({
    mutationFn: (payload: { worker_ids: string[]; start: string; end: string }) =>
      api<Verdict[]>(`/sites/${siteId}/readiness/`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: (data) => setResults(data),
  });

  const counts = useMemo(() => {
    if (!results) return { green: 0, amber: 0, red: 0 };
    return results.reduce((acc, v) => {
      acc[v.decision] = (acc[v.decision] ?? 0) + 1;
      return acc;
    }, { green: 0, amber: 0, red: 0 } as Record<Verdict["decision"], number>);
  }, [results]);

  const allSelected = workers.length > 0 && selected.size === workers.length;

  function toggle(id: string) {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  }

  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(workers.map((w) => w.id)));
  }

  function runCheck() {
    if (selected.size === 0) return;
    if (new Date(end) < new Date(start)) {
      alert("End date must be on or after the start date.");
      return;
    }
    check.mutate({ worker_ids: [...selected], start, end });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">
            Deployment readiness {site && `— ${site.name}`}
          </h1>
          <p className="text-sm text-gray-600">
            Pick workers and a date window. We'll check inductions, medicals,
            and competencies and tell you who's cleared, who has warnings, and who's blocked.
          </p>
        </div>
        <Link href="/sites"><Button variant="secondary">Back to sites</Button></Link>
      </div>

      {/* Date window + select-all bar */}
      <Card>
        <CardBody className="flex flex-wrap items-end gap-4">
          <label className="block">
            <span className="text-xs text-gray-600">Deployment start</span>
            <Input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="block mt-1" />
          </label>
          <label className="block">
            <span className="text-xs text-gray-600">Deployment end</span>
            <Input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className="block mt-1" />
          </label>
          <div className="ml-auto flex items-center gap-3">
            <span className="text-sm text-gray-500">{selected.size} of {workers.length} selected</span>
            <Button variant="secondary" onClick={toggleAll} disabled={workers.length === 0}>
              {allSelected ? "Clear all" : "Select all"}
            </Button>
            <Button onClick={runCheck} disabled={selected.size === 0 || check.isPending}>
              {check.isPending ? "Checking…" : "Check readiness"}
            </Button>
          </div>
        </CardBody>
      </Card>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Worker picker */}
        <Card>
          <CardHeader><h2 className="font-semibold">Workers</h2></CardHeader>
          <CardBody className="max-h-[480px] overflow-y-auto">
            {loadingWorkers ? (
              <p className="text-gray-500 text-sm">Loading workers…</p>
            ) : workers.length === 0 ? (
              <p className="text-gray-500 text-sm">No active workers.</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {workers.map((w) => (
                  <li key={w.id}>
                    <label className="flex items-center gap-3 py-2 cursor-pointer">
                      <input type="checkbox" checked={selected.has(w.id)}
                             onChange={() => toggle(w.id)}
                             className="h-4 w-4 rounded border-gray-300" />
                      <div className="flex-1">
                        <div className="text-sm font-medium">{w.full_name}</div>
                        <div className="text-xs text-gray-500">
                          {w.clock_no} · {w.job_title || "no job title"}
                        </div>
                      </div>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        {/* Results */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Verdict</h2>
              {results && (
                <div className="flex gap-2 text-xs">
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">{counts.green} cleared</span>
                  <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700">{counts.amber} warnings</span>
                  <span className="px-2 py-0.5 rounded bg-red-50 text-red-700">{counts.red} blocked</span>
                </div>
              )}
            </div>
          </CardHeader>
          <CardBody className="max-h-[480px] overflow-y-auto">
            {check.isError && (
              <p className="text-red-600 text-sm">Couldn't run the check. Try again.</p>
            )}
            {!results && !check.isPending && (
              <p className="text-gray-500 text-sm">Pick workers and a date window, then click Check readiness.</p>
            )}
            {check.isPending && <p className="text-gray-500 text-sm">Running checks…</p>}
            {results && (
              <ul className="space-y-2">
                {results.map((v) => {
                  const s = decisionStyles[v.decision];
                  const Icon = s.icon;
                  return (
                    <li key={v.worker_id}
                        className={cn("border-l-4 bg-white rounded-md p-3 shadow-sm", s.bar)}>
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-sm">{v.full_name}</span>
                        <span className={cn("inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded", s.chip)}>
                          <Icon className="h-3.5 w-3.5" /> {s.label}
                        </span>
                      </div>
                      {v.reasons.length > 0 ? (
                        <ul className="mt-2 text-xs text-gray-600 list-disc list-inside space-y-0.5">
                          {v.reasons.map((r, i) => <li key={i}>{r}</li>)}
                        </ul>
                      ) : (
                        <p className="mt-2 text-xs text-gray-500">All required docs valid for the deployment window.</p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
