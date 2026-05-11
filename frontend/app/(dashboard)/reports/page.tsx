"use client";
/**
 * Reports — HSE file export + worker certificate download + 90-day expiry forecast.
 *
 * Replaces the old prompt() hack with a proper site selector and worker picker.
 */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileText, Download, AlertTriangle } from "lucide-react";

import { api } from "@/lib/api";
import { qk } from "@/lib/queries";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface Site    { id: string; name: string; region: string; }
interface Worker  { id: string; full_name: string; clock_no: string; job_title: string; }
interface Expiry  { id: string; worker: string; doc: string; expiry: string; days: number; }

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

// ─── HSE File export ─────────────────────────────────────────────────────────
function HseExportCard() {
  const [siteId, setSiteId] = useState("");
  const [busy,   setBusy]   = useState(false);
  const [msg,    setMsg]    = useState<{ ok: boolean; text: string } | null>(null);

  const { data: sitesResp } = useQuery<{ results: Site[] }>({
    queryKey: qk.sites,
    queryFn: () => api("/sites/"),
  });
  const sites = sitesResp?.results ?? [];

  async function generate() {
    if (!siteId) return;
    setBusy(true);
    setMsg(null);
    try {
      const token = localStorage.getItem("ss_access");
      const res = await fetch(`${API}/reports/hse-file/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ site_id: siteId }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setMsg({ ok: false, text: body?.error ?? `Server error (${res.status}).` });
        return;
      }
      const ct = res.headers.get("content-type") ?? "";
      const blob = await res.blob();
      const url  = URL.createObjectURL(blob);
      const safeName = chosen?.name.replace(/\s+/g, "_") ?? "HSE_file";

      if (ct.includes("pdf")) {
        const a = document.createElement("a");
        a.href = url;
        a.download = `${safeName}.pdf`;
        a.click();
        setMsg({ ok: true, text: "HSE file downloaded." });
      } else {
        // HTML fallback (dev without WeasyPrint) — open in new tab, use File → Print → Save as PDF
        window.open(url, "_blank");
        setMsg({ ok: true, text: "Opened in new tab — use File → Print → Save as PDF." });
      }
    } catch {
      setMsg({ ok: false, text: "Failed to generate the HSE file. Try again." });
    } finally {
      setBusy(false);
    }
  }

  const chosen = sites.find(s => s.id === siteId);

  return (
    <Card>
      <CardHeader>
        <h2 className="font-semibold flex items-center gap-2">
          <FileText className="h-4 w-4" /> HSE file export
        </h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Generates a full compliance pack (workers, documents, inductions, permits) for a site.
        </p>
      </CardHeader>
      <CardBody className="space-y-3">
        <label className="block">
          <span className="text-xs text-gray-600">Select site</span>
          <select
            value={siteId}
            onChange={e => { setSiteId(e.target.value); setMsg(null); }}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-gray-500 focus:outline-none"
          >
            <option value="">— choose a site —</option>
            {sites.map(s => (
              <option key={s.id} value={s.id}>{s.name} {s.region ? `· ${s.region}` : ""}</option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-3">
          <Button
            onClick={generate}
            disabled={!siteId || busy}
            className="inline-flex items-center gap-1.5"
          >
            <Download className="h-4 w-4" />
            {busy ? "Generating…" : "Generate HSE file"}
          </Button>
          {chosen && !busy && !msg && (
            <span className="text-xs text-gray-500">for {chosen.name}</span>
          )}
        </div>

        {msg && (
          <p className={`text-sm rounded-md px-3 py-2 ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>
            {msg.text}
          </p>
        )}
      </CardBody>
    </Card>
  );
}

// ─── Worker certificate ───────────────────────────────────────────────────────
function WorkerCertCard() {
  const [workerId, setWorkerId] = useState("");
  const [busy,     setBusy]     = useState(false);
  const [err,      setErr]      = useState<string | null>(null);

  const { data: workersResp } = useQuery<{ results: Worker[] }>({
    queryKey: qk.workers("active"),
    queryFn: () => api("/workers/?status=active"),
  });
  const workers = workersResp?.results ?? [];

  async function download() {
    if (!workerId) return;
    setBusy(true);
    setErr(null);
    try {
      const token = localStorage.getItem("ss_access");
      const res = await fetch(`${API}/reports/worker/${workerId}/certificate/`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      // If the response is HTML (WeasyPrint unavailable in dev), open in new tab
      const ct = res.headers.get("content-type") ?? "";
      const blob = await res.blob();
      const url  = URL.createObjectURL(blob);

      if (ct.includes("pdf")) {
        // Real PDF — download it
        const a = document.createElement("a");
        a.href = url;
        a.download = `worker-certificate-${workerId}.pdf`;
        a.click();
      } else {
        // HTML fallback (dev without WeasyPrint) — open in new tab
        window.open(url, "_blank");
      }
    } catch {
      setErr("Couldn't generate the certificate. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <h2 className="font-semibold flex items-center gap-2">
          <Download className="h-4 w-4" /> Worker compliance certificate
        </h2>
        <p className="text-xs text-gray-500 mt-0.5">
          One-page PDF showing a worker's current documents, inductions, and permit history.
        </p>
      </CardHeader>
      <CardBody className="space-y-3">
        <label className="block">
          <span className="text-xs text-gray-600">Select worker</span>
          <select
            value={workerId}
            onChange={e => { setWorkerId(e.target.value); setErr(null); }}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-gray-500 focus:outline-none"
          >
            <option value="">— choose a worker —</option>
            {workers.map(w => (
              <option key={w.id} value={w.id}>
                {w.full_name} {w.clock_no ? `(${w.clock_no})` : ""} {w.job_title ? `· ${w.job_title}` : ""}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-3">
          <Button
            onClick={download}
            disabled={!workerId || busy}
            className="inline-flex items-center gap-1.5"
          >
            <Download className="h-4 w-4" />
            {busy ? "Generating…" : "Download certificate"}
          </Button>
          <span className="text-xs text-gray-400">PDF · opens in new tab in dev mode</span>
        </div>

        {err && (
          <p className="text-sm rounded-md px-3 py-2 bg-red-50 text-red-600">{err}</p>
        )}
      </CardBody>
    </Card>
  );
}

// ─── 90-day forecast table ────────────────────────────────────────────────────
function ForecastCard() {
  const { data, isLoading } = useQuery<{ items: Expiry[]; count: number }>({
    queryKey: qk.forecast,
    queryFn: () => api("/reports/expiry-forecast/"),
  });

  function urgencyChip(days: number) {
    if (days < 0)   return <span className="px-2 py-0.5 rounded text-xs bg-red-50 text-red-700">Expired {-days}d ago</span>;
    if (days <= 14) return <span className="px-2 py-0.5 rounded text-xs bg-red-50 text-red-700">{days}d left</span>;
    if (days <= 30) return <span className="px-2 py-0.5 rounded text-xs bg-amber-50 text-amber-700">{days}d left</span>;
    return              <span className="px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-600">{days}d left</span>;
  }

  return (
    <Card>
      <CardHeader>
        <h2 className="font-semibold flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-500" />
          Next 90 days — {isLoading ? "…" : `${data?.count ?? 0} expiries`}
        </h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Documents expiring within the next 90 days, sorted by urgency.
        </p>
      </CardHeader>
      <CardBody>
        {isLoading ? (
          <p className="text-sm text-gray-500">Loading forecast…</p>
        ) : !data?.items.length ? (
          <p className="text-sm text-gray-500">No documents expiring in the next 90 days. 🎉</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-gray-500 uppercase">
                <tr>
                  <th className="text-left py-2">Worker</th>
                  <th className="text-left py-2">Document</th>
                  <th className="text-left py-2">Expires</th>
                  <th className="text-right py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.items.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 font-medium">{r.worker}</td>
                    <td className="py-2 text-gray-600">{r.doc}</td>
                    <td className="py-2 text-gray-600">{r.expiry}</td>
                    <td className="py-2 text-right">{urgencyChip(r.days)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardBody>
    </Card>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function ReportsPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Reports</h1>
        <p className="text-sm text-gray-600">
          Generate compliance documents and stay ahead of expiries.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <HseExportCard />
        <WorkerCertCard />
      </div>

      <ForecastCard />
    </div>
  );
}
