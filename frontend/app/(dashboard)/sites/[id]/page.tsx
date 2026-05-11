"use client";
/**
 * Site detail — guide §6 hooks for site-specific compliance view.
 * Single API call to /api/sites/{id}/full/ returns site + assignments + inductions + permits.
 */
import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, MapPin, ShieldCheck, Users, ClipboardCheck, ChevronRight } from "lucide-react";

import { api } from "@/lib/api";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ScheduleInductionModal } from "@/components/sites/schedule-induction-modal";

interface SiteFull {
  site: {
    id: string;
    name: string;
    region: string;
    induction_validity_months: number;
    status: string;
  };
  assignments: Array<{ id: string; worker_id: string; worker_name: string;
    worker_clock_no: string; worker_job_title: string;
    start_date: string | null; end_date: string | null; status: string; }>;
  inductions: Array<{ id: string; worker_id: string; worker_name: string;
    worker_clock_no: string; completed_date: string | null; expiry_date: string | null;
    days_until_expiry: number | null; }>;
  permits: Array<{ id: string; permit_type: string; valid_from: string | null;
    valid_to: string | null; status: string; worker_count: number; }>;
  stats: { active_assignments: number; valid_inductions: number;
    expired_inductions: number; open_permits: number; };
}

const permitStatusStyles: Record<string, string> = {
  draft:     "bg-gray-100 text-gray-700",
  submitted: "bg-blue-50 text-blue-700",
  approved:  "bg-emerald-50 text-emerald-700",
  active:    "bg-emerald-50 text-emerald-700",
  closed:    "bg-gray-100 text-gray-500",
  rejected:  "bg-red-50 text-red-700",
};

function inductionChip(days: number | null) {
  if (days === null) return <span className="text-xs text-gray-400">—</span>;
  if (days < 0)     return <span className="px-2 py-0.5 rounded text-xs bg-red-50 text-red-700">Expired {-days}d ago</span>;
  if (days <= 30)   return <span className="px-2 py-0.5 rounded text-xs bg-amber-50 text-amber-700">In {days}d</span>;
  return <span className="px-2 py-0.5 rounded text-xs bg-emerald-50 text-emerald-700">In {days}d</span>;
}

export default function SiteDetail() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const qc = useQueryClient();
  const [inducting, setInducting] = useState(false);

  const { data, isLoading, error } = useQuery<SiteFull>({
    queryKey: ["site", id, "full"],
    queryFn: () => api(`/sites/${id}/full/`),
  });

  if (isLoading || !data) return <p className="text-gray-500">Loading site…</p>;
  if (error)              return <p className="text-red-600">Couldn't load this site.</p>;

  const s = data.site;

  return (
    <div className="space-y-4">
      <Link href="/sites" className="text-sm text-gray-600 hover:text-gray-900 inline-flex items-center gap-1">
        <ArrowLeft className="h-4 w-4" /> Back to sites
      </Link>

      {/* Header */}
      <Card>
        <CardBody className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-start gap-3">
            <div className="h-12 w-12 rounded-lg bg-gray-900 text-white grid place-items-center">
              <MapPin className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold">{s.name}</h1>
              <p className="text-sm text-gray-600">
                {s.region || "—"} · Induction valid for {s.induction_validity_months} months
              </p>
            </div>
          </div>
          <Link href={`/sites/${s.id}/readiness`}>
            <Button>Check deployment readiness →</Button>
          </Link>
        </CardBody>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label="Active assignments"  value={data.stats.active_assignments} tone="gray" />
        <Stat label="Valid inductions"    value={data.stats.valid_inductions}   tone="emerald" />
        <Stat label="Expired inductions"  value={data.stats.expired_inductions} tone="red" />
        <Stat label="Open permits"        value={data.stats.open_permits}       tone="blue" />
      </div>

      {/* Inductions */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold flex items-center gap-2">
              <ShieldCheck className="h-4 w-4" /> Site inductions
            </h2>
            <Button onClick={() => setInducting(true)}>
              + Record induction
            </Button>
          </div>
        </CardHeader>
        <CardBody>
          {data.inductions.length === 0 ? (
            <p className="text-sm text-gray-500">No inductions on file for this site.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-xs text-gray-500 uppercase">
                <tr><th className="text-left py-1">Worker</th>
                    <th className="text-left py-1">Completed</th>
                    <th className="text-left py-1">Expires</th>
                    <th className="text-right py-1"></th>
                    <th className="text-right py-1 w-12"></th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.inductions.map(i => (
                  <tr key={i.id}>
                    <td className="py-2">
                      <Link href={`/workers/${i.worker_id}`} className="font-medium hover:text-blue-600">
                        {i.worker_name}
                      </Link>
                      <span className="text-xs text-gray-500 ml-2">{i.worker_clock_no}</span>
                    </td>
                    <td className="py-2 text-gray-600">{i.completed_date ?? "—"}</td>
                    <td className="py-2 text-gray-600">{i.expiry_date ?? "—"}</td>
                    <td className="py-2 text-right">{inductionChip(i.days_until_expiry)}</td>
                    <td className="py-2 text-right">
                      <Link href={`/workers/${i.worker_id}`} className="text-gray-400 hover:text-gray-700">
                        <ChevronRight className="h-4 w-4 inline" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>

      {/* Assignments */}
      <Card>
        <CardHeader>
          <h2 className="font-semibold flex items-center gap-2">
            <Users className="h-4 w-4" /> Worker assignments
          </h2>
        </CardHeader>
        <CardBody>
          {data.assignments.length === 0 ? (
            <p className="text-sm text-gray-500">No workers assigned to this site yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-xs text-gray-500 uppercase">
                <tr><th className="text-left py-1">Worker</th>
                    <th className="text-left py-1">Job title</th>
                    <th className="text-left py-1">From</th>
                    <th className="text-left py-1">To</th>
                    <th className="text-left py-1">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.assignments.map(a => (
                  <tr key={a.id}>
                    <td className="py-2">
                      <Link href={`/workers/${a.worker_id}`} className="font-medium hover:text-blue-600">
                        {a.worker_name}
                      </Link>
                      <span className="text-xs text-gray-500 ml-2">{a.worker_clock_no}</span>
                    </td>
                    <td className="py-2 text-gray-600">{a.worker_job_title || "—"}</td>
                    <td className="py-2 text-gray-600">{a.start_date ?? "—"}</td>
                    <td className="py-2 text-gray-600">{a.end_date ?? "ongoing"}</td>
                    <td className="py-2">
                      <span className={cn("text-xs px-2 py-0.5 rounded capitalize",
                            a.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-600")}>
                        {a.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>

      {inducting && (
        <ScheduleInductionModal
          siteId={s.id}
          inductionValidityMonths={s.induction_validity_months}
          onClose={() => setInducting(false)}
          onCreated={() => {
            setInducting(false);
            qc.invalidateQueries({ queryKey: ["site", id, "full"] });
          }}
        />
      )}

      {/* Permits */}
      <Card>
        <CardHeader>
          <h2 className="font-semibold flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4" /> Recent permits at this site
          </h2>
        </CardHeader>
        <CardBody>
          {data.permits.length === 0 ? (
            <p className="text-sm text-gray-500">No permits raised here yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-xs text-gray-500 uppercase">
                <tr><th className="text-left py-1">Type</th>
                    <th className="text-left py-1">Workers</th>
                    <th className="text-left py-1">From</th>
                    <th className="text-left py-1">To</th>
                    <th className="text-left py-1">Status</th>
                    <th className="text-right py-1"></th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.permits.map(p => (
                  <tr key={p.id}>
                    <td className="py-2 font-medium">{p.permit_type}</td>
                    <td className="py-2 text-gray-600">{p.worker_count}</td>
                    <td className="py-2 text-gray-600">{p.valid_from ?? "—"}</td>
                    <td className="py-2 text-gray-600">{p.valid_to ?? "—"}</td>
                    <td className="py-2">
                      <span className={cn("text-xs px-2 py-0.5 rounded capitalize",
                            permitStatusStyles[p.status] ?? "bg-gray-100")}>
                        {p.status}
                      </span>
                    </td>
                    <td className="py-2 text-right">
                      <Link href={`/permits/${p.id}`} className="text-blue-600 text-sm hover:underline">
                        Open →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: "gray" | "red" | "emerald" | "blue" }) {
  const tones = {
    gray:    "bg-white",
    emerald: value > 0 ? "bg-emerald-50" : "bg-white",
    red:     value > 0 ? "bg-red-50"     : "bg-white",
    blue:    value > 0 ? "bg-blue-50"    : "bg-white",
  };
  return (
    <div className={cn("rounded-lg border border-gray-200 p-4", tones[tone])}>
      <div className="text-2xl font-semibold">{value}</div>
      <div className="text-xs text-gray-600 mt-1">{label}</div>
    </div>
  );
}
