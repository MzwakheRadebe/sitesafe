"use client";
/**
 * Approval queue — all documents waiting for review.
 * Safety officer approves / rejects without leaving this screen.
 */
import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle, XCircle, Inbox } from "lucide-react";

import { api } from "@/lib/api";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast-store";

interface PendingDoc {
  id: string;
  original_filename: string;
  document_type: string;
  worker: string;         // worker id (from serializer)
  issued_date: string | null;
  expiry_date: string | null;
  file_url: string;
  status: string;
}

interface WorkerDocFull {
  id: string;
  original_filename: string;
  document_type: number;
  worker: string;
  issued_date: string | null;
  expiry_date: string | null;
  file_url: string;
  status: string;
  rejection_reason: string;
  days_until_expiry: number | null;
}

// The list endpoint returns worker_document objects with nested names
interface PendingDocEnriched {
  id: string;
  original_filename: string;
  doc_type_name: string;
  worker_name: string;
  worker_id: string;
  issued_date: string | null;
  expiry_date: string | null;
  file_url: string;
}

function RejectModal({ docId, onClose, onDone }: {
  docId: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const [reason, setReason] = useState("");
  const reject = useMutation({
    mutationFn: () => api(`/documents/worker/${docId}/reject/`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
    onSuccess: () => { toast.success("Document rejected"); onDone(); },
    onError: (e: any) => toast.error("Reject failed", e?.message),
  });

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4"
         onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-sm p-5 space-y-3">
        <h3 className="font-semibold">Reject document</h3>
        <label className="block">
          <span className="text-xs text-gray-600">Reason (shown to uploader)</span>
          <textarea
            value={reason}
            onChange={e => setReason(e.target.value)}
            rows={3}
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-gray-400"
            placeholder="e.g. Expiry date is not visible in the scan."
          />
        </label>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={reject.isPending}>Cancel</Button>
          <Button onClick={() => reject.mutate()} disabled={reject.isPending || !reason.trim()}>
            {reject.isPending ? "Rejecting…" : "Reject"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function ApprovalsPage() {
  const qc = useQueryClient();
  const [rejectingId, setRejectingId] = useState<string | null>(null);

  // Fetch all pending_review worker documents
  // Backend supports ?status=pending_review
  const { data, isLoading } = useQuery<{ count: number; results: any[] }>({
    queryKey: ["approvals", "pending"],
    queryFn: () => api("/documents/worker/?status=pending_review"),
  });

  const approve = useMutation({
    mutationFn: (id: string) => api(`/documents/worker/${id}/approve/`, { method: "POST" }),
    onSuccess: () => {
      toast.success("Document approved");
      qc.invalidateQueries({ queryKey: ["approvals"] });
      qc.invalidateQueries({ queryKey: ["triage"] });
    },
    onError: (e: any) => toast.error("Approve failed", e?.message),
  });

  const docs: any[] = data?.results ?? [];

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Approvals</h1>
        <p className="text-sm text-gray-600">Documents waiting for your review.</p>
      </header>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Inbox className="h-4 w-4 text-yellow-600" />
            <span className="font-semibold">Pending review</span>
            {!isLoading && (
              <span className="ml-auto text-sm text-gray-500">{docs.length} document{docs.length !== 1 ? "s" : ""}</span>
            )}
          </div>
        </CardHeader>
        <CardBody>
          {isLoading ? (
            <p className="text-sm text-gray-500">Loading…</p>
          ) : docs.length === 0 ? (
            <div className="py-10 text-center">
              <CheckCircle className="h-8 w-8 mx-auto text-emerald-400 mb-2" />
              <p className="text-sm text-gray-600 font-medium">All clear — nothing pending.</p>
              <p className="text-xs text-gray-400 mt-1">New uploads will appear here automatically.</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-xs text-gray-500 uppercase">
                <tr>
                  <th className="text-left py-1">Worker</th>
                  <th className="text-left py-1">Document</th>
                  <th className="text-left py-1">Expires</th>
                  <th className="text-left py-1">File</th>
                  <th className="text-right py-1">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {docs.map((doc) => (
                  <tr key={doc.id}>
                    <td className="py-2">
                      <Link href={`/workers/${doc.worker}`} className="font-medium hover:text-blue-600">
                        Worker
                      </Link>
                    </td>
                    <td className="py-2 text-gray-700">{doc.original_filename}</td>
                    <td className="py-2 text-gray-600">{doc.expiry_date ?? "—"}</td>
                    <td className="py-2">
                      {doc.file_url && !doc.file_url.startsWith("s3://") ? (
                        <a href={doc.file_url} target="_blank" rel="noreferrer"
                           className="text-blue-600 hover:underline text-xs">View</a>
                      ) : (
                        <span className="text-xs text-gray-400">{doc.file_url?.slice(0, 30) ?? "—"}</span>
                      )}
                    </td>
                    <td className="py-2 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/workers/${doc.worker}`}
                              className="text-xs text-gray-500 hover:underline">
                          Open worker →
                        </Link>
                        <button
                          onClick={() => approve.mutate(doc.id)}
                          disabled={approve.isPending}
                          className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-medium"
                        >
                          <CheckCircle className="h-3 w-3" /> Approve
                        </button>
                        <button
                          onClick={() => setRejectingId(doc.id)}
                          className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded bg-red-50 text-red-700 hover:bg-red-100 font-medium"
                        >
                          <XCircle className="h-3 w-3" /> Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>

      {rejectingId && (
        <RejectModal
          docId={rejectingId}
          onClose={() => setRejectingId(null)}
          onDone={() => {
            setRejectingId(null);
            qc.invalidateQueries({ queryKey: ["approvals"] });
            qc.invalidateQueries({ queryKey: ["triage"] });
          }}
        />
      )}
    </div>
  );
}
