"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Plus, ClipboardCheck } from "lucide-react";

import { api } from "@/lib/api";
import { qk } from "@/lib/queries";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RaisePermitModal } from "@/components/permits/raise-permit-modal";
import { cn } from "@/lib/utils";

interface PermitListRow {
  id: string;
  permit_type: string;
  site: string;          // site UUID from backend serializer
  valid_from: string;
  valid_to: string;
  status: string;
}
interface Site { id: string; name: string; }

const statusStyles: Record<string, string> = {
  draft:     "bg-gray-100 text-gray-700",
  submitted: "bg-blue-50 text-blue-700",
  approved:  "bg-emerald-50 text-emerald-700",
  active:    "bg-emerald-50 text-emerald-700",
  closed:    "bg-gray-100 text-gray-500",
  rejected:  "bg-red-50 text-red-700",
};

export default function PermitsPage() {
  const [raising, setRaising] = useState(false);

  const { data: permitsResp, refetch } = useQuery<{ results: PermitListRow[] }>({
    queryKey: qk.permits,
    queryFn: () => api("/permits/"),
  });
  const { data: sitesResp } = useQuery<{ results: Site[] }>({
    queryKey: ["sites"],
    queryFn: () => api("/sites/"),
  });

  const sitesById = new Map((sitesResp?.results ?? []).map(s => [s.id, s.name]));
  const rows = permitsResp?.results ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Permits</h1>
          <p className="text-sm text-gray-600">
            Hot work, confined space, working at heights, excavation. Eligibility is checked on submit.
          </p>
        </div>
        <Button onClick={() => setRaising(true)}>
          <Plus className="h-4 w-4 mr-1" /> Raise permit
        </Button>
      </div>

      <Card>
        <CardHeader>
          <h2 className="font-semibold flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4" /> All permits
          </h2>
        </CardHeader>
        <CardBody>
          {rows.length === 0 ? (
            <p className="text-sm text-gray-500">No permits yet. Click Raise permit to start.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-xs text-gray-500 uppercase">
                <tr><th className="text-left py-1">Type</th>
                    <th className="text-left py-1">Site</th>
                    <th className="text-left py-1">Valid from</th>
                    <th className="text-left py-1">Valid to</th>
                    <th className="text-left py-1">Status</th>
                    <th className="text-right py-1"></th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 font-medium">{p.permit_type}</td>
                    <td className="py-2 text-gray-600">{sitesById.get(p.site) ?? "—"}</td>
                    <td className="py-2 text-gray-600">{p.valid_from}</td>
                    <td className="py-2 text-gray-600">{p.valid_to}</td>
                    <td className="py-2">
                      <span className={cn("text-xs px-2 py-0.5 rounded capitalize",
                            statusStyles[p.status] ?? "bg-gray-100")}>
                        {p.status}
                      </span>
                    </td>
                    <td className="py-2 text-right">
                      <Link href={`/permits/${p.id}`} className="text-sm text-blue-600 hover:underline">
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

      {raising && (
        <RaisePermitModal
          sites={sitesResp?.results ?? []}
          onClose={() => setRaising(false)}
          onCreated={() => { setRaising(false); refetch(); }}
        />
      )}
    </div>
  );
}
