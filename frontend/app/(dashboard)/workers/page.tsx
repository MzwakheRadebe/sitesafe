"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Plus, Search, Users } from "lucide-react";

import { api } from "@/lib/api";
import { qk } from "@/lib/queries";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AddWorkerModal } from "@/components/workers/add-worker-modal";
import { ImportWorkersModal } from "@/components/workers/import-workers-modal";
import { cn } from "@/lib/utils";

interface Worker {
  id: string; clock_no: string; full_name: string; job_title: string;
  status: string; id_number_masked: string;
}

export default function WorkersPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);

  const { data, isLoading } = useQuery<{ count: number; results: Worker[] }>({
    queryKey: qk.workers(q),
    queryFn: () => api(`/workers/?q=${encodeURIComponent(q)}`),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Workers</h1>
          <p className="text-sm text-gray-600">
            {data?.count ?? "…"} on your roster.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setImporting(true)}>
            Import CSV
          </Button>
          <Button onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4 mr-1" /> Add worker
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input value={q} onChange={(e) => setQ(e.target.value)}
                   placeholder="Search by name or clock number"
                   className="pl-9 w-full" />
          </div>
        </CardHeader>
        <CardBody>
          {isLoading ? (
            <p className="text-gray-500 text-sm">Loading…</p>
          ) : (data?.results ?? []).length === 0 ? (
            <div className="py-8 text-center">
              <Users className="h-8 w-8 mx-auto text-gray-300" />
              <p className="text-sm text-gray-500 mt-2">
                {q ? "No workers match that search." : "No workers on your roster yet."}
              </p>
              {!q && (
                <Button onClick={() => setAdding(true)} className="mt-3">
                  <Plus className="h-4 w-4 mr-1" /> Add your first worker
                </Button>
              )}
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-xs text-gray-500 uppercase">
                <tr><th className="text-left py-1">Name</th>
                    <th className="text-left py-1">Clock #</th>
                    <th className="text-left py-1">Job title</th>
                    <th className="text-left py-1">Status</th>
                    <th className="text-right py-1"></th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(data?.results ?? []).map((w) => (
                  <tr key={w.id}>
                    <td className="py-2">
                      <Link href={`/workers/${w.id}`} className="font-medium hover:text-blue-600">
                        {w.full_name}
                      </Link>
                    </td>
                    <td className="py-2 text-gray-600 font-mono text-xs">{w.clock_no}</td>
                    <td className="py-2 text-gray-600">{w.job_title || "—"}</td>
                    <td className="py-2">
                      <span className={cn("text-xs px-2 py-0.5 rounded capitalize",
                            w.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-600")}>
                        {w.status}
                      </span>
                    </td>
                    <td className="py-2 text-right">
                      <Link href={`/workers/${w.id}`} className="text-sm text-blue-600 hover:underline">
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

      {importing && (
        <ImportWorkersModal onClose={() => setImporting(false)} />
      )}

      {adding && (
        <AddWorkerModal
          onClose={() => setAdding(false)}
          onCreated={(w) => {
            setAdding(false);
            qc.invalidateQueries({ queryKey: ["workers"] });
            // Jump straight to the new worker's detail page so the officer
            // can immediately attach documents.
            router.push(`/workers/${w.id}`);
          }}
        />
      )}
    </div>
  );
}
