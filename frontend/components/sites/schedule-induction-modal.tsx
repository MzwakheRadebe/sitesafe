"use client";
import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/lib/toast-store";

interface Worker { id: string; full_name: string; clock_no: string; }

function addMonths(dateStr: string, months: number): string {
  const d = new Date(dateStr);
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

export function ScheduleInductionModal({
  siteId,
  inductionValidityMonths,
  onClose,
  onCreated,
}: {
  siteId: string;
  inductionValidityMonths: number;
  onClose: () => void;
  onCreated: () => void;
}) {
  const today = new Date().toISOString().slice(0, 10);

  const [workerId, setWorkerId]           = useState("");
  const [completedDate, setCompletedDate] = useState(today);
  const [expiryDate, setExpiryDate]       = useState(() => addMonths(today, inductionValidityMonths));
  const [workerSearch, setWorkerSearch]   = useState("");

  // Auto-recalculate expiry when completed date changes
  useEffect(() => {
    if (completedDate) setExpiryDate(addMonths(completedDate, inductionValidityMonths));
  }, [completedDate, inductionValidityMonths]);

  const { data: workerData } = useQuery<{ results: Worker[] }>({
    queryKey: ["workers", workerSearch],
    queryFn: () => api(`/workers/?q=${encodeURIComponent(workerSearch)}`),
  });

  const create = useMutation({
    mutationFn: () => api("/inductions/", {
      method: "POST",
      body: JSON.stringify({
        worker: workerId,
        site: siteId,
        completed_date: completedDate,
        expiry_date: expiryDate,
      }),
    }),
    onSuccess: () => {
      toast.success("Induction recorded");
      onCreated();
    },
    onError: (e: any) => {
      const msg = e?.body?.error?.fields
        ? Object.values(e.body.error.fields).flat().join(", ")
        : e?.message ?? "Try again.";
      toast.error("Couldn't save induction", msg);
    },
  });

  const workers = workerData?.results ?? [];
  const formValid = !!workerId && !!completedDate && !!expiryDate;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4 overflow-y-auto"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <Card className="w-full max-w-md my-8">
        <CardHeader><h3 className="font-semibold">Record site induction</h3></CardHeader>
        <CardBody className="space-y-3">

          {/* Worker search */}
          <label className="block">
            <span className="text-xs text-gray-600">Worker *</span>
            <Input
              value={workerSearch}
              onChange={e => { setWorkerSearch(e.target.value); setWorkerId(""); }}
              placeholder="Search by name or clock number"
              className="mt-1 w-full"
            />
            {workers.length > 0 && !workerId && (
              <ul className="mt-1 border border-gray-200 rounded-md shadow-sm max-h-40 overflow-y-auto">
                {workers.map(w => (
                  <li key={w.id}>
                    <button
                      type="button"
                      onClick={() => { setWorkerId(w.id); setWorkerSearch(`${w.full_name} (${w.clock_no})`); }}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex justify-between"
                    >
                      <span>{w.full_name}</span>
                      <span className="text-xs text-gray-500 font-mono">{w.clock_no}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {workerId && (
              <p className="text-xs text-emerald-700 mt-0.5">✓ Worker selected</p>
            )}
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-gray-600">Date completed *</span>
              <Input
                type="date"
                value={completedDate}
                onChange={e => setCompletedDate(e.target.value)}
                className="mt-1 w-full"
              />
            </label>
            <label className="block">
              <span className="text-xs text-gray-600">
                Expiry date *
                <span className="text-gray-400 ml-1">(auto-set)</span>
              </span>
              <Input
                type="date"
                value={expiryDate}
                onChange={e => setExpiryDate(e.target.value)}
                className="mt-1 w-full"
              />
            </label>
          </div>

          <p className="text-xs text-gray-500">
            Expiry auto-calculated at {inductionValidityMonths} months from completion — adjust if needed.
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={onClose} disabled={create.isPending}>Cancel</Button>
            <Button onClick={() => create.mutate()} disabled={!formValid || create.isPending}>
              {create.isPending ? "Saving…" : "Record induction"}
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
