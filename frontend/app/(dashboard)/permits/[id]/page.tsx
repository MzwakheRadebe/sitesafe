"use client";
import { useState } from "react";
import { useParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, XCircle, Calendar, MapPin, FileText, Users } from "lucide-react";

import { api } from "@/lib/api";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/lib/toast-store";
import { cn } from "@/lib/utils";

interface Permit {
  id: string;
  permit_type: string;
  site: string;
  scope: string;
  valid_from: string;
  valid_to: string;
  eskom_reference_no: string;
  status: string;
  raised_by: string | null;
  approved_by: string | null;
  approved_at: string | null;
  workers: string[];
}
interface Site { id: string; name: string; region: string; }
interface WorkerLite { id: string; full_name: string; clock_no: string; job_title: string; }

const statusStyles: Record<string, string> = {
  draft:     "bg-gray-100 text-gray-700",
  submitted: "bg-blue-50 text-blue-700",
  approved:  "bg-emerald-50 text-emerald-700",
  active:    "bg-emerald-50 text-emerald-700",
  closed:    "bg-gray-100 text-gray-500",
  rejected:  "bg-red-50 text-red-700",
};

export default function PermitDetail() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const qc = useQueryClient();

  const [confirming, setConfirming] = useState<"approve" | "reject" | null>(null);

  const { data: permit, isLoading } = useQuery<Permit>({
    queryKey: ["permit", id],
    queryFn: () => api(`/permits/${id}/`),
  });

  const { data: site } = useQuery<Site>({
    queryKey: ["site", permit?.site],
    queryFn: () => api(`/sites/${permit!.site}/`),
    enabled: !!permit?.site,
  });

  const { data: workersResp } = useQuery<{ results: WorkerLite[] }>({
    queryKey: ["workers", "all"],
    queryFn: () => api("/workers/"),
  });
  const workersById = new Map((workersResp?.results ?? []).map(w => [w.id, w]));

  const action = useMutation({
    mutationFn: (decision: "approve" | "reject") =>
      api(`/permits/${id}/${decision}/`, { method: "POST" }),
    onSuccess: (_data, decision) => {
      setConfirming(null);
      qc.invalidateQueries({ queryKey: ["permit", id] });
      qc.invalidateQueries({ queryKey: ["permits"] });
      toast.success(
        decision === "approve" ? "Permit approved" : "Permit rejected",
        decision === "approve"
          ? "Workers can now go on site for this permit."
          : "The permit is marked rejected and won't be acted on.",
      );
    },
    onError: (e: any) => {
      setConfirming(null);
      toast.error("Action failed", e?.message ?? "Try again.");
    },
  });

  if (isLoading || !permit) return <p className="text-gray-500">Loading permit…</p>;

  const canDecide = ["draft", "submitted"].includes(permit.status);
  const workers = permit.workers.map(id => workersById.get(id)).filter(Boolean) as WorkerLite[];

  return (
    <div className="space-y-4">
      <Link href="/permits" className="text-sm text-gray-600 hover:text-gray-900 inline-flex items-center gap-1">
        <ArrowLeft className="h-4 w-4" /> Back to permits
      </Link>

      {/* Header */}
      <Card>
        <CardBody className="space-y-3">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-2xl font-semibold">{permit.permit_type}</h1>
              <p className="text-sm text-gray-600 mt-1">
                {site?.name ?? "…"} {site?.region && <>· {site.region}</>}
              </p>
            </div>
            <span className={cn("text-xs px-2 py-0.5 rounded uppercase font-medium",
                  statusStyles[permit.status] ?? "bg-gray-100")}>
              {permit.status}
            </span>
          </div>

          {canDecide && (
            <div className="flex gap-2 pt-2 border-t border-gray-100">
              <Button onClick={() => setConfirming("approve")} disabled={action.isPending}>
                <CheckCircle2 className="h-4 w-4 mr-1" /> Approve
              </Button>
              <Button variant="secondary" onClick={() => setConfirming("reject")} disabled={action.isPending}
                      className="text-red-700 hover:bg-red-50">
                <XCircle className="h-4 w-4 mr-1" /> Reject
              </Button>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Details grid */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <h2 className="font-semibold flex items-center gap-2">
              <Calendar className="h-4 w-4" /> Validity
            </h2>
          </CardHeader>
          <CardBody className="text-sm space-y-1">
            <div><span className="text-gray-500">From:</span> <span className="font-medium">{permit.valid_from}</span></div>
            <div><span className="text-gray-500">To:</span>   <span className="font-medium">{permit.valid_to}</span></div>
            {permit.approved_at && (
              <div className="text-xs text-gray-500 pt-2 border-t border-gray-100 mt-2">
                Approved at {new Date(permit.approved_at).toLocaleString()}
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="font-semibold flex items-center gap-2">
              <FileText className="h-4 w-4" /> Reference & scope
            </h2>
          </CardHeader>
          <CardBody className="text-sm space-y-2">
            <div>
              <span className="text-gray-500">Reference: </span>
              <span className="font-mono text-xs">{permit.eskom_reference_no || "—"}</span>
            </div>
            <div>
              <div className="text-gray-500 text-xs mb-0.5">Scope of work</div>
              <p className="text-sm">{permit.scope || <span className="text-gray-400">(not provided)</span>}</p>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Workers */}
      <Card>
        <CardHeader>
          <h2 className="font-semibold flex items-center gap-2">
            <Users className="h-4 w-4" /> Workers on permit ({workers.length})
          </h2>
        </CardHeader>
        <CardBody>
          {workers.length === 0 ? (
            <p className="text-sm text-gray-500">No workers attached.</p>
          ) : (
            <ul className="divide-y divide-gray-100 text-sm">
              {workers.map(w => (
                <li key={w.id} className="py-2 flex items-center justify-between">
                  <Link href={`/workers/${w.id}`} className="font-medium hover:text-blue-600">
                    {w.full_name}
                  </Link>
                  <span className="text-xs text-gray-500">{w.clock_no} · {w.job_title || "—"}</span>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <ConfirmDialog
        open={confirming === "approve"}
        title="Approve this permit?"
        description={
          <p>
            Approving authorises the listed workers to go on site for {permit.permit_type.toLowerCase()}
            from {permit.valid_from} to {permit.valid_to}. The audit log records the approval.
          </p>
        }
        confirmLabel="Approve permit"
        pending={action.isPending}
        onCancel={() => setConfirming(null)}
        onConfirm={() => action.mutate("approve")}
      />

      <ConfirmDialog
        open={confirming === "reject"}
        destructive
        title="Reject this permit?"
        description={<p>Rejected permits can't be acted on. The raiser will need to fix the issue and submit again.</p>}
        confirmLabel="Reject permit"
        pending={action.isPending}
        onCancel={() => setConfirming(null)}
        onConfirm={() => action.mutate("reject")}
      />
    </div>
  );
}
