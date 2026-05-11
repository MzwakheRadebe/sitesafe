"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { MapPin, Plus, X } from "lucide-react";

import { api } from "@/lib/api";
import { qk } from "@/lib/queries";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/lib/toast-store";
import { cn } from "@/lib/utils";

interface Site {
  id: string;
  name: string;
  region: string;
  status: string;
  induction_validity_months: number;
}

// ─── Add-site modal ──────────────────────────────────────────────────────────
function AddSiteModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({
    name: "",
    region: "",
    induction_validity_months: 12,
    status: "active",
  });
  const [err, setErr] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: () => api("/sites/", {
      method: "POST",
      body: JSON.stringify(form),
    }),
    onSuccess: () => {
      toast.success("Site added", `${form.name} is ready to use.`);
      onCreated();
    },
    onError: (e: any) => {
      setErr(e?.body?.name?.[0] ?? e?.message ?? "Couldn't create the site.");
    },
  });

  function set(k: keyof typeof form, v: string | number) {
    setForm(f => ({ ...f, [k]: v }));
    setErr(null);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <h2 className="font-semibold">Add site</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <label className="block">
            <span className="text-xs text-gray-600">Site name <span className="text-red-500">*</span></span>
            <Input
              className="mt-1 w-full"
              placeholder="Eskom Kendal Power Station"
              value={form.name}
              onChange={e => set("name", e.target.value)}
            />
          </label>

          <label className="block">
            <span className="text-xs text-gray-600">Region / province</span>
            <Input
              className="mt-1 w-full"
              placeholder="Mpumalanga"
              value={form.region}
              onChange={e => set("region", e.target.value)}
            />
          </label>

          <label className="block">
            <span className="text-xs text-gray-600">Induction validity (months)</span>
            <Input
              type="number"
              min={1}
              max={60}
              className="mt-1 w-full"
              value={form.induction_validity_months}
              onChange={e => set("induction_validity_months", parseInt(e.target.value, 10) || 12)}
            />
            <p className="text-xs text-gray-400 mt-1">
              How long a site induction stays valid. Typical for Eskom is 12 months.
            </p>
          </label>

          <label className="block">
            <span className="text-xs text-gray-600">Status</span>
            <select
              value={form.status}
              onChange={e => set("status", e.target.value)}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-gray-500 focus:outline-none"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </label>

          {err && <p className="text-sm text-red-600">{err}</p>}
        </div>

        <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-4">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            onClick={() => create.mutate()}
            disabled={!form.name.trim() || create.isPending}
          >
            {create.isPending ? "Adding…" : "Add site"}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function SitesPage() {
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);

  const { data, isLoading } = useQuery<{ results: Site[] }>({
    queryKey: qk.sites,
    queryFn: () => api("/sites/"),
  });

  const sites = data?.results ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Sites</h1>
          <p className="text-sm text-gray-600">
            Power stations, mines, and other principal-contractor sites where your workers operate.
          </p>
        </div>
        <Button onClick={() => setAdding(true)}>
          <Plus className="h-4 w-4 mr-1" /> Add site
        </Button>
      </div>

      <Card>
        <CardHeader>
          <h2 className="font-semibold flex items-center gap-2">
            <MapPin className="h-4 w-4" /> All sites
          </h2>
        </CardHeader>
        <CardBody>
          {isLoading ? (
            <p className="text-sm text-gray-500">Loading sites…</p>
          ) : sites.length === 0 ? (
            <div className="py-8 text-center">
              <MapPin className="h-8 w-8 mx-auto text-gray-300" />
              <p className="text-sm text-gray-500 mt-2">No sites yet.</p>
              <Button onClick={() => setAdding(true)} className="mt-3">
                <Plus className="h-4 w-4 mr-1" /> Add your first site
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {sites.map((s) => (
                <li key={s.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-md bg-gray-100 grid place-items-center shrink-0">
                      <MapPin className="h-4 w-4 text-gray-500" />
                    </div>
                    <div className="min-w-0">
                      <Link href={`/sites/${s.id}`} className="font-medium hover:text-blue-600 truncate block">
                        {s.name}
                      </Link>
                      <p className="text-xs text-gray-500">
                        {[s.region, `${s.induction_validity_months}mo induction`].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <span className={cn(
                      "text-xs px-2 py-0.5 rounded capitalize",
                      s.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"
                    )}>
                      {s.status}
                    </span>
                    <Link href={`/sites/${s.id}`} className="text-sm text-gray-600 hover:text-gray-900">
                      Details →
                    </Link>
                    <Link href={`/sites/${s.id}/readiness`} className="text-sm text-blue-600 hover:underline">
                      Readiness →
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      {adding && (
        <AddSiteModal
          onClose={() => setAdding(false)}
          onCreated={() => {
            setAdding(false);
            qc.invalidateQueries({ queryKey: qk.sites });
          }}
        />
      )}
    </div>
  );
}
