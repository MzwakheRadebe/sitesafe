"use client";
/**
 * Audit log viewer — guide §12 Layer 7.
 *
 * Append-only timeline of every state change in the tenant. Filters by
 * entity type, action, date range. Click a row to see the full payload.
 */
import { useState, useMemo, Fragment } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Shield, ChevronDown, ChevronRight as ChevronR, FileText } from "lucide-react";

import { api } from "@/lib/api";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AuditLog {
  id: string;
  created_at: string;
  user: string | null;
  user_email: string | null;
  user_full_name: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  before_state: Record<string, any>;
  after_state: Record<string, any>;
  ip_address: string | null;
  user_agent: string | null;
}

const ENTITY_TYPES = [
  { value: "",                  label: "All entities" },
  { value: "worker",            label: "Workers" },
  { value: "worker_document",   label: "Worker documents" },
  { value: "company_document",  label: "Company documents" },
  { value: "site",              label: "Sites" },
  { value: "site_assignment",   label: "Site assignments" },
  { value: "site_induction",    label: "Site inductions" },
  { value: "permit",            label: "Permits" },
];

const actionStyles = (action: string) => {
  if (action.endsWith("_created")) return "bg-emerald-50 text-emerald-700";
  if (action.endsWith("_deleted")) return "bg-red-50 text-red-700";
  if (action.endsWith("_updated")) return "bg-blue-50 text-blue-700";
  return "bg-gray-100 text-gray-700";
};

function deepLink(entity: string, id: string | null) {
  if (!id) return null;
  if (entity === "worker")            return `/workers/${id}`;
  if (entity === "site")              return `/sites/${id}`;
  if (entity === "permit")            return `/permits/${id}`;
  return null;
}

export default function AuditPage() {
  const [entity, setEntity] = useState("");
  const [from,   setFrom]   = useState("");
  const [to,     setTo]     = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const params = useMemo(() => {
    const p = new URLSearchParams();
    if (entity) p.set("entity_type", entity);
    if (from)   p.set("from", from);
    if (to)     p.set("to", to);
    return p.toString();
  }, [entity, from, to]);

  const { data, isLoading } = useQuery<{ count: number; results: AuditLog[] }>({
    queryKey: ["audit", entity, from, to],
    queryFn: () => api(`/audit/?${params}`),
  });

  function toggle(id: string) {
    const next = new Set(expanded);
    next.has(id) ? next.delete(id) : next.add(id);
    setExpanded(next);
  }

  function clearFilters() {
    setEntity(""); setFrom(""); setTo("");
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold flex items-center gap-2">
          <Shield className="h-6 w-6" /> Audit log
        </h1>
        <p className="text-sm text-gray-600">
          Append-only record of every change. Retained 7 years per POPIA / DMRE expectations.
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardBody>
          <div className="grid sm:grid-cols-4 gap-3 items-end">
            <label className="block">
              <span className="text-xs text-gray-600">Entity</span>
              <select value={entity} onChange={e => setEntity(e.target.value)}
                      className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm">
                {ENTITY_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-gray-600">From</span>
              <Input type="date" value={from} onChange={e => setFrom(e.target.value)} className="mt-1 w-full" />
            </label>
            <label className="block">
              <span className="text-xs text-gray-600">To</span>
              <Input type="date" value={to} onChange={e => setTo(e.target.value)} className="mt-1 w-full" />
            </label>
            <Button variant="secondary" onClick={clearFilters}>Clear filters</Button>
          </div>
        </CardBody>
      </Card>

      {/* Log */}
      <Card>
        <CardHeader>
          <h2 className="font-semibold flex items-center gap-2">
            <FileText className="h-4 w-4" /> Events ({data?.count ?? "…"})
          </h2>
        </CardHeader>
        <CardBody>
          {isLoading ? (
            <p className="text-sm text-gray-500">Loading…</p>
          ) : (data?.results ?? []).length === 0 ? (
            <p className="text-sm text-gray-500 py-6 text-center">
              No audit events match these filters.
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-xs text-gray-500 uppercase">
                <tr>
                  <th className="text-left py-1 w-6"></th>
                  <th className="text-left py-1">When</th>
                  <th className="text-left py-1">Who</th>
                  <th className="text-left py-1">Action</th>
                  <th className="text-left py-1">Entity</th>
                  <th className="text-left py-1">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data!.results.map(row => {
                  const isOpen = expanded.has(row.id);
                  const link = deepLink(row.entity_type, row.entity_id);
                  return (
                    <Fragment key={row.id}>
                      <tr className="hover:bg-gray-50 cursor-pointer" onClick={() => toggle(row.id)}>
                        <td className="py-2 align-top">
                          {isOpen
                            ? <ChevronDown className="h-4 w-4 text-gray-400" />
                            : <ChevronR    className="h-4 w-4 text-gray-400" />}
                        </td>
                        <td className="py-2 align-top whitespace-nowrap text-xs text-gray-600">
                          {new Date(row.created_at).toLocaleString()}
                        </td>
                        <td className="py-2 align-top">
                          {row.user_full_name ?? row.user_email ?? <span className="text-gray-400">system</span>}
                        </td>
                        <td className="py-2 align-top">
                          <span className={cn("text-xs px-2 py-0.5 rounded font-mono", actionStyles(row.action))}>
                            {row.action}
                          </span>
                        </td>
                        <td className="py-2 align-top">
                          <span className="capitalize text-gray-700">{row.entity_type.replace(/_/g, " ")}</span>
                          {row.entity_id && (
                            <span className="text-xs text-gray-400 ml-1 font-mono">
                              {row.entity_id.slice(0, 8)}
                            </span>
                          )}
                          {link && (
                            <Link href={link} className="text-xs text-blue-600 hover:underline ml-2"
                                  onClick={e => e.stopPropagation()}>
                              open →
                            </Link>
                          )}
                        </td>
                        <td className="py-2 align-top text-xs text-gray-500 font-mono">
                          {row.ip_address ?? "—"}
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="bg-gray-50">
                          <td></td>
                          <td colSpan={5} className="py-3 pr-4">
                            <div className="grid md:grid-cols-2 gap-3">
                              <PayloadBlock title="Before" data={row.before_state} />
                              <PayloadBlock title="After"  data={row.after_state}  />
                            </div>
                            {row.user_agent && (
                              <p className="text-xs text-gray-500 mt-2 truncate">
                                <span className="font-semibold">UA:</span> {row.user_agent}
                              </p>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function PayloadBlock({ title, data }: { title: string; data: Record<string, any> }) {
  const empty = !data || Object.keys(data).length === 0;
  return (
    <div className="rounded-md border border-gray-200 bg-white p-2">
      <div className="text-xs font-semibold text-gray-700 mb-1">{title}</div>
      {empty ? (
        <p className="text-xs text-gray-400 italic">— empty —</p>
      ) : (
        <pre className="text-xs font-mono whitespace-pre-wrap break-all max-h-48 overflow-auto">
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </div>
  );
}
