"use client";
/**
 * Login-time triage — guide §6 Flow 1.
 * First screen tells the SHE manager what to do, ranked by urgency.
 * Server returns the bucketed list pre-sorted; this component is presentation only.
 */
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { api } from "@/lib/api";
import { qk } from "@/lib/queries";
import { Card, CardHeader, CardBody } from "@/components/ui/card";
import { AlertCircle, Clock, Inbox, Activity, BellOff } from "lucide-react";
import { toast } from "@/lib/toast-store";

interface TriageItem {
  kind: string;
  id?: string;
  label: string;
  days?: number;
  deep_link?: string;
}
interface TriageResp {
  as_of: string;
  red: TriageItem[]; amber: TriageItem[]; yellow: TriageItem[]; blue: TriageItem[];
  counts: Record<string, number>;
}

const buckets = [
  { key: "red",    title: "Needs attention",  desc: "Already non-compliant — deploy blocked.", icon: AlertCircle, color: "text-red-600 bg-red-50 border-red-200" },
  { key: "amber",  title: "Due soon",          desc: "Expires within your default lead time.",  icon: Clock,       color: "text-amber-600 bg-amber-50 border-amber-200" },
  { key: "yellow", title: "Pending approval",  desc: "Documents waiting on you.",                icon: Inbox,       color: "text-yellow-600 bg-yellow-50 border-yellow-200" },
  { key: "blue",   title: "Recent activity",   desc: "For context, not action.",                 icon: Activity,    color: "text-blue-600 bg-blue-50 border-blue-200" },
] as const;

function SnoozeButton({ item }: { item: TriageItem }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);

  const doSnooze = useMutation({
    mutationFn: (days: number) => api("/triage/snooze/", {
      method: "POST",
      body: JSON.stringify({ kind: item.kind, item_id: item.id, days }),
    }),
    onSuccess: (_, days) => {
      toast.success("Snoozed", `Hidden for ${days} day${days !== 1 ? "s" : ""}.`);
      qc.invalidateQueries({ queryKey: qk.triage });
      setOpen(false);
    },
    onError: () => toast.error("Snooze failed"),
  });

  if (!item.id) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="p-1 rounded text-gray-400 hover:text-gray-600 hover:bg-gray-100"
        title="Snooze this item"
      >
        <BellOff className="h-3.5 w-3.5" />
      </button>
      {open && (
        <div className="absolute right-0 top-6 z-10 bg-white border border-gray-200 rounded-md shadow-lg text-sm w-36">
          {[7, 14, 30].map(d => (
            <button
              key={d}
              onClick={() => doSnooze.mutate(d)}
              disabled={doSnooze.isPending}
              className="w-full text-left px-3 py-2 hover:bg-gray-50 text-gray-700"
            >
              {d} days
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function TriagePage() {
  const { data, isLoading, error } = useQuery<TriageResp>({
    queryKey: qk.triage,
    queryFn: () => api<TriageResp>("/triage/"),
  });

  if (isLoading || !data) return <p className="text-gray-500">Loading your triage…</p>;
  if (error)              return <p className="text-red-600">Couldn't load triage. Refresh the page.</p>;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">Triage</h1>
        <p className="text-sm text-gray-600">
          As of {data.as_of}. Work top-down — red first, then amber.
        </p>
      </header>

      {buckets.map(({ key, title, desc, icon: Icon, color }) => {
        const items = ((data as any)[key] as TriageItem[]) ?? [];
        return (
          <Card key={key}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`p-1.5 rounded-md border ${color}`}><Icon className="h-4 w-4" /></span>
                  <div>
                    <h2 className="font-semibold">{title}</h2>
                    <p className="text-xs text-gray-500">{desc}</p>
                  </div>
                </div>
                <span className="text-sm text-gray-500">{items.length}</span>
              </div>
            </CardHeader>
            <CardBody>
              {items.length === 0
                ? <p className="text-sm text-gray-500">Nothing here.</p>
                : <ul className="divide-y divide-gray-100">
                    {items.slice(0, 20).map((it, i) => (
                      <li key={`${it.id ?? i}`} className="py-2 flex items-center justify-between gap-4">
                        <span className="text-sm flex-1">{it.label}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          {key !== "blue" && it.id && <SnoozeButton item={it} />}
                          {it.deep_link && (
                            <Link href={it.deep_link as any} className="text-sm text-blue-600 hover:underline">
                              Open →
                            </Link>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>}
            </CardBody>
          </Card>
        );
      })}
    </div>
  );
}
