"use client";
/**
 * Worker detail — guide §6 Flow 4 (the click-through from triage / worker list).
 * Single API call to /api/workers/{id}/full/ returns worker + docs + assignments
 * + inductions + permits in one round-trip (no N+1).
 */
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowLeft, FileText, MapPin, ShieldCheck, ClipboardCheck, Plus, Pencil, Trash2, Download } from "lucide-react";

import { api } from "@/lib/api";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/lib/toast-store";
import { cn } from "@/lib/utils";

interface WorkerFull {
  worker: {
    id: string; full_name: string; clock_no: string; job_title: string;
    status: string; nationality: string; id_number_masked: string;
    emergency_contact_name: string; emergency_contact_no: string;
  };
  documents: Array<{ id: string; type_code: string; type_name: string;
    issued_date: string | null; expiry_date: string | null;
    status: string; issuing_body: string; original_filename: string;
    days_until_expiry: number | null; }>;
  assignments: Array<{ id: string; site_id: string; site_name: string;
    start_date: string | null; end_date: string | null; status: string; }>;
  inductions: Array<{ id: string; site_id: string; site_name: string;
    completed_date: string | null; expiry_date: string | null;
    days_until_expiry: number | null; }>;
  permits: Array<{ id: string; permit_type: string; site_name: string;
    valid_from: string | null; valid_to: string | null; status: string; }>;
  stats: { total_docs: number; expired: number; expiring_soon: number; pending: number; };
}
interface DocType { id: string; code: string; name: string; default_validity_months: number | null; scope: string; }

const statusStyles: Record<string, string> = {
  approved:       "bg-emerald-50 text-emerald-700",
  pending_review: "bg-yellow-50 text-yellow-700",
  rejected:       "bg-red-50 text-red-700",
  expired:        "bg-gray-100 text-gray-700",
};

function expiryChip(days: number | null) {
  if (days === null) return null;
  if (days < 0)      return <span className="px-2 py-0.5 rounded text-xs bg-red-50 text-red-700">Expired {-days}d ago</span>;
  if (days <= 7)     return <span className="px-2 py-0.5 rounded text-xs bg-red-50 text-red-700">In {days}d</span>;
  if (days <= 30)    return <span className="px-2 py-0.5 rounded text-xs bg-amber-50 text-amber-700">In {days}d</span>;
  return <span className="px-2 py-0.5 rounded text-xs bg-emerald-50 text-emerald-700">In {days}d</span>;
}

export default function WorkerDetail() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;
  const qc = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { data, isLoading, error } = useQuery<WorkerFull>({
    queryKey: ["worker", id, "full"],
    queryFn: () => api(`/workers/${id}/full/`),
  });

  const delWorker = useMutation({
    mutationFn: () => api(`/workers/${id}/`, { method: "DELETE" }),
    onSuccess: () => {
      const name = data?.worker.full_name ?? "Worker";
      toast.success("Worker removed", `${name} is no longer on your roster.`);
      qc.invalidateQueries({ queryKey: ["workers"] });
      router.push("/workers");
    },
    onError: (e: any) => {
      setConfirmDelete(false);
      toast.error("Couldn't remove worker", e?.message ?? "Try again.");
    },
  });

  if (isLoading || !data) return <p className="text-gray-500">Loading worker…</p>;
  if (error)              return <p className="text-red-600">Couldn't load this worker. {String((error as any).message)}</p>;

  const w = data.worker;
  const initials = w.full_name.split(" ").map(s => s[0]).join("").slice(0, 2).toUpperCase();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link href="/workers" className="text-sm text-gray-600 hover:text-gray-900 inline-flex items-center gap-1">
          <ArrowLeft className="h-4 w-4" /> Back to workers
        </Link>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            onClick={async () => {
              try {
                const base = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";
                const t = typeof window !== "undefined" ? localStorage.getItem("ss_access") : null;
                const res = await fetch(`${base}/reports/worker/${id}/certificate/`, {
                  headers: t ? { Authorization: `Bearer ${t}` } : {},
                });
                if (!res.ok) throw new Error(`Server returned ${res.status}`);
                const isPdf = res.headers.get("content-type")?.includes("pdf");
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                if (isPdf) {
                  const a = document.createElement("a");
                  a.href = url; a.download = `compliance_${w.clock_no || w.id}.pdf`;
                  a.click();
                } else {
                  // WeasyPrint not installed → open HTML in new tab so user can print to PDF
                  window.open(url, "_blank");
                  toast.info("Opened printable HTML",
                    "Install WeasyPrint on the server for direct PDF output.");
                }
                setTimeout(() => URL.revokeObjectURL(url), 10000);
              } catch (e: any) {
                toast.error("Couldn't download certificate", e?.message);
              }
            }}
          >
            <Download className="h-4 w-4 mr-1" /> Compliance certificate
          </Button>
          <Button variant="secondary" onClick={() => setConfirmDelete(true)}
                  className="text-red-700 hover:bg-red-50">
            <Trash2 className="h-4 w-4 mr-1" /> Delete worker
          </Button>
        </div>
      </div>

      {/* Header */}
      <Card>
        <CardBody className="flex items-start gap-4">
          <div className="h-14 w-14 rounded-full bg-gray-900 text-white grid place-items-center text-lg font-semibold">
            {initials}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold">{w.full_name}</h1>
              <span className={cn("text-xs px-2 py-0.5 rounded uppercase",
                w.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-600")}>
                {w.status}
              </span>
            </div>
            <p className="text-sm text-gray-600">
              Clock <span className="font-medium">{w.clock_no}</span>
              {w.job_title ? <> · {w.job_title}</> : null}
              {w.nationality ? <> · {w.nationality}</> : null}
            </p>
            {w.id_number_masked && (
              <p className="text-xs text-gray-500 mt-1">ID: {w.id_number_masked}</p>
            )}
          </div>
        </CardBody>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label="Documents"     value={data.stats.total_docs}     tone="gray" />
        <Stat label="Expired"       value={data.stats.expired}        tone="red" />
        <Stat label="Expiring ≤30d" value={data.stats.expiring_soon}  tone="amber" />
        <Stat label="Pending review" value={data.stats.pending}       tone="yellow" />
      </div>

      {/* Documents */}
      <DocumentsCard workerId={id} documents={data.documents}
                     onChanged={() => qc.invalidateQueries({ queryKey: ["worker", id, "full"] })} />

      {/* Site inductions */}
      <Card>
        <CardHeader><h2 className="font-semibold flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Site inductions</h2></CardHeader>
        <CardBody>
          {data.inductions.length === 0 ? (
            <p className="text-sm text-gray-500">No site inductions on record.</p>
          ) : (
            <ul className="divide-y divide-gray-100 text-sm">
              {data.inductions.map(i => (
                <li key={i.id} className="py-2 flex items-center justify-between">
                  <div>
                    <div className="font-medium">{i.site_name}</div>
                    <div className="text-xs text-gray-500">
                      Completed {i.completed_date ?? "—"} · Expires {i.expiry_date ?? "—"}
                    </div>
                  </div>
                  {expiryChip(i.days_until_expiry)}
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      {/* Site assignments */}
      <Card>
        <CardHeader><h2 className="font-semibold flex items-center gap-2"><MapPin className="h-4 w-4" /> Site assignments</h2></CardHeader>
        <CardBody>
          {data.assignments.length === 0 ? (
            <p className="text-sm text-gray-500">No site assignments yet.</p>
          ) : (
            <ul className="divide-y divide-gray-100 text-sm">
              {data.assignments.map(a => (
                <li key={a.id} className="py-2 flex items-center justify-between">
                  <div>
                    <div className="font-medium">{a.site_name}</div>
                    <div className="text-xs text-gray-500">{a.start_date} → {a.end_date ?? "ongoing"}</div>
                  </div>
                  <span className="text-xs text-gray-500 capitalize">{a.status}</span>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      {/* Permits */}
      <Card>
        <CardHeader><h2 className="font-semibold flex items-center gap-2"><ClipboardCheck className="h-4 w-4" /> Recent permits</h2></CardHeader>
        <CardBody>
          {data.permits.length === 0 ? (
            <p className="text-sm text-gray-500">Not on any permits.</p>
          ) : (
            <ul className="divide-y divide-gray-100 text-sm">
              {data.permits.map(p => (
                <li key={p.id} className="py-2 flex items-center justify-between">
                  <div>
                    <div className="font-medium">{p.permit_type} — {p.site_name}</div>
                    <div className="text-xs text-gray-500">{p.valid_from} → {p.valid_to}</div>
                  </div>
                  <span className="text-xs text-gray-500 capitalize">{p.status}</span>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <ConfirmDialog
        open={confirmDelete}
        destructive
        title={`Remove ${w.full_name} from your roster?`}
        description={
          <div className="space-y-1">
            <p>This will delete the worker record and all linked data.</p>
            <ul className="text-xs text-gray-600 list-disc list-inside">
              <li>{data.documents.length} document(s)</li>
              <li>{data.inductions.length} site induction(s)</li>
              <li>{data.assignments.length} site assignment(s)</li>
              <li>Removed from {data.permits.length} permit(s)</li>
            </ul>
            <p className="text-xs text-gray-500 pt-1">
              The audit log keeps a permanent record of this deletion.
            </p>
          </div>
        }
        confirmLabel="Yes, remove worker"
        pending={delWorker.isPending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => delWorker.mutate()}
      />
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: "gray" | "red" | "amber" | "yellow" }) {
  const tones = {
    gray:   "bg-white",
    red:    value > 0 ? "bg-red-50"    : "bg-white",
    amber:  value > 0 ? "bg-amber-50"  : "bg-white",
    yellow: value > 0 ? "bg-yellow-50" : "bg-white",
  };
  return (
    <div className={cn("rounded-lg border border-gray-200 p-4", tones[tone])}>
      <div className="text-2xl font-semibold">{value}</div>
      <div className="text-xs text-gray-600 mt-1">{label}</div>
    </div>
  );
}

type DocRow = WorkerFull["documents"][number];

function DocumentsCard({ workerId, documents, onChanged }: {
  workerId: string;
  documents: DocRow[];
  onChanged: () => void;
}) {
  const [editing, setEditing] = useState<DocRow | "new" | null>(null);
  const [toDelete, setToDelete] = useState<DocRow | null>(null);

  const del = useMutation({
    mutationFn: (docId: string) => api(`/documents/worker/${docId}/`, { method: "DELETE" }),
    onSuccess: () => {
      const name = toDelete?.type_name ?? "Document";
      setToDelete(null);
      onChanged();
      toast.success("Document deleted", `${name} has been removed.`);
    },
    onError: (e: any) => toast.error("Couldn't delete document", e?.message ?? "Try again."),
  });

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold flex items-center gap-2"><FileText className="h-4 w-4" /> Documents</h2>
            <Button onClick={() => setEditing("new")} className="text-xs">
              <Plus className="h-3 w-3 mr-1" /> Add document
            </Button>
          </div>
        </CardHeader>
        <CardBody>
          {documents.length === 0 ? (
            <p className="text-sm text-gray-500">No documents yet. Click "Add document" to upload one.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-xs text-gray-500 uppercase">
                <tr><th className="text-left py-1">Type</th>
                    <th className="text-left py-1">Issued</th>
                    <th className="text-left py-1">Expires</th>
                    <th className="text-left py-1">Status</th>
                    <th className="text-left py-1"></th>
                    <th className="text-right py-1 w-20">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {documents.map(d => (
                  <tr key={d.id}>
                    <td className="py-2">{d.type_name}</td>
                    <td className="py-2 text-gray-600">{d.issued_date ?? "—"}</td>
                    <td className="py-2 text-gray-600">{d.expiry_date ?? "—"}</td>
                    <td className="py-2">
                      <span className={cn("text-xs px-2 py-0.5 rounded", statusStyles[d.status] ?? "bg-gray-100")}>
                        {d.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="py-2">{expiryChip(d.days_until_expiry)}</td>
                    <td className="py-2 text-right">
                      <button title="Edit"   onClick={() => setEditing(d)}
                              className="p-1 rounded hover:bg-gray-100 text-gray-600">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button title="Delete" onClick={() => setToDelete(d)} disabled={del.isPending}
                              className="p-1 rounded hover:bg-red-50 text-red-600 ml-1 disabled:opacity-50">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>

      {editing && (
        <DocumentFormModal
          workerId={workerId}
          initial={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); onChanged(); }}
        />
      )}

      <ConfirmDialog
        open={!!toDelete}
        destructive
        title="Delete this document?"
        description={
          toDelete && (
            <div className="space-y-1">
              <p>You're about to permanently remove:</p>
              <div className="rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm">
                <div className="font-medium text-gray-900">{toDelete.type_name}</div>
                <div className="text-xs text-gray-600">
                  {toDelete.original_filename}
                  {toDelete.expiry_date && <> · expires {toDelete.expiry_date}</>}
                </div>
              </div>
              <p className="text-xs text-gray-500 pt-1">
                This can't be undone. The audit log will record who deleted it and when.
              </p>
            </div>
          )
        }
        confirmLabel="Delete document"
        pending={del.isPending}
        onCancel={() => setToDelete(null)}
        onConfirm={() => toDelete && del.mutate(toDelete.id)}
      />
    </>
  );
}

function DocumentFormModal({ workerId, initial, onClose, onSaved }: {
  workerId: string;
  initial: DocRow | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = initial !== null;

  const { data: types } = useQuery<DocType[]>({
    queryKey: ["doc-types-worker"],
    queryFn: async () => {
      const r = await api<{ results: DocType[] } | DocType[]>("/documents/types/");
      const list = Array.isArray(r) ? r : r.results;
      return list.filter(t => t.scope === "worker");
    },
  });

  // Pre-fill from existing doc on edit
  const initialTypeId = isEdit
    ? (types ?? []).find(t => t.code === initial!.type_code)?.id ?? ""
    : "";

  const [typeId, setTypeId]           = useState(initialTypeId);
  const [issued, setIssued]           = useState(initial?.issued_date ?? "");
  const [expiry, setExpiry]           = useState(initial?.expiry_date ?? "");
  const [issuingBody, setIssuingBody] = useState(initial?.issuing_body ?? "");
  const [filename, setFilename]       = useState(initial?.original_filename ?? "document.pdf");
  const [fileUrl, setFileUrl]         = useState("s3://demo/document.pdf");
  const [docStatus, setDocStatus]     = useState(initial?.status ?? "approved");

  // When the types list arrives after an edit click, resolve the typeId
  useEffect(() => {
    if (isEdit && !typeId && types && initial) {
      const found = types.find(t => t.code === initial.type_code);
      if (found) setTypeId(found.id);
    }
  }, [isEdit, typeId, types, initial]);

  function pickType(id: string) {
    setTypeId(id);
    const t = types?.find(x => x.id === id);
    if (t?.default_validity_months && issued) {
      const d = new Date(issued);
      d.setMonth(d.getMonth() + t.default_validity_months);
      setExpiry(d.toISOString().slice(0, 10));
    }
  }

  // Compare against the immutable original document props (not the local
  // typeId state, which resolves asynchronously when the types list loads).
  function changedFields(): string[] {
    const changes: string[] = [];
    const currentTypeCode  = types?.find(t => t.id === typeId)?.code ?? "";
    const originalTypeCode = initial?.type_code ?? "";
    if (currentTypeCode !== originalTypeCode)                            changes.push("type");
    if (issued      !== (initial?.issued_date  ?? ""))                   changes.push("issued date");
    if (expiry      !== (initial?.expiry_date  ?? ""))                   changes.push("expiry date");
    if (issuingBody !== (initial?.issuing_body ?? ""))                   changes.push("issuing body");
    if (filename    !== (initial?.original_filename ?? "document.pdf")) changes.push("filename");
    if (docStatus   !== (initial?.status ?? "approved"))                 changes.push("status");
    return changes;
  }

  const save = useMutation({
    mutationFn: () => {
      const body: Record<string, any> = {
        document_type: typeId,
        issued_date: issued || null,
        expiry_date: expiry || null,
        issuing_body: issuingBody,
        original_filename: filename,
        status: docStatus,
      };
      if (!isEdit) {
        body.worker = workerId;
        body.file_url = fileUrl;
        body.file_hash = "0".repeat(64);  // dev placeholder
      }
      return api(
        isEdit ? `/documents/worker/${initial!.id}/` : "/documents/worker/",
        { method: isEdit ? "PATCH" : "POST", body: JSON.stringify(body) },
      );
    },
    onSuccess: () => {
      if (isEdit) {
        const fields = changedFields();
        if (fields.length === 0) {
          toast.info("No changes to save", "The document is unchanged.");
        } else {
          toast.success(
            "Document updated",
            `Updated ${fields.length === 1 ? fields[0] : `${fields.length} fields`}.`,
          );
        }
      } else {
        toast.success("Document added", "It's now visible on this worker's record.");
      }
      onSaved();
    },
    onError: (e: any) => toast.error("Save failed", e?.message ?? "Please try again."),
  });

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader><h3 className="font-semibold">{isEdit ? "Edit document" : "Add document"}</h3></CardHeader>
        <CardBody className="space-y-3">
          <label className="block">
            <span className="text-xs text-gray-600">Document type</span>
            <select value={typeId} onChange={e => pickType(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm">
              <option value="">— Select —</option>
              {(types ?? []).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-gray-600">Issued</span>
              <Input type="date" value={issued} onChange={e => setIssued(e.target.value)} className="block mt-1 w-full" />
            </label>
            <label className="block">
              <span className="text-xs text-gray-600">Expires</span>
              <Input type="date" value={expiry} onChange={e => setExpiry(e.target.value)} className="block mt-1 w-full" />
            </label>
          </div>

          <label className="block">
            <span className="text-xs text-gray-600">Issuing body</span>
            <Input value={issuingBody} onChange={e => setIssuingBody(e.target.value)} placeholder="e.g. ABC Medical" className="block mt-1 w-full" />
          </label>

          <label className="block">
            <span className="text-xs text-gray-600">Status</span>
            <select value={docStatus} onChange={e => setDocStatus(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm">
              <option value="approved">Approved</option>
              <option value="pending_review">Pending review</option>
              <option value="rejected">Rejected</option>
              <option value="expired">Expired</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs text-gray-600">Filename</span>
            <Input value={filename} onChange={e => setFilename(e.target.value)} className="block mt-1 w-full" />
          </label>

          {!isEdit && (
            <label className="block">
              <span className="text-xs text-gray-600">File URL (S3 ref or https)</span>
              <Input value={fileUrl} onChange={e => setFileUrl(e.target.value)} className="block mt-1 w-full font-mono text-xs" />
              <span className="text-xs text-gray-500">In production this is filled by the S3 presigned upload step.</span>
            </label>
          )}

          {save.isError && (
            <p className="text-xs text-red-600">{String((save.error as any)?.message ?? "Save failed")}</p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button onClick={() => save.mutate()} disabled={!typeId || save.isPending}>
              {save.isPending ? "Saving…" : isEdit ? "Save changes" : "Save"}
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
