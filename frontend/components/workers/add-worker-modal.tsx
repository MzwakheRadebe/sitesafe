"use client";
import { useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/lib/toast-store";
import { validateSaId, validatePassport, validateMobile, normalizeMobile, formatMobile } from "@/lib/validators";

// Sorted by family then alphabetically. RP = Responsible Person (electrical
// HV designation), REP = Site Representative.
const JOB_TITLES = [
  // Trades
  "Boilermaker", "Welder", "Rigger", "Electrician", "Fitter", "Driver",
  // Support
  "Assistant", "Cleaner", "General Worker",
  // Frontline supervision
  "Foreman", "Supervisor", "Site Supervisor",
  // Management
  "REP", "RP", "Site Manager", "Safety Officer", "Safety Manager",
];

const NATIONALITIES = [
  { code: "ZA",    label: "South African" },
  { code: "ZW",    label: "Zimbabwean" },
  { code: "MZ",    label: "Mozambican" },
  { code: "BW",    label: "Botswanan" },
  { code: "ZM",    label: "Zambian" },
  { code: "LS",    label: "Lesotho" },
  { code: "SZ",    label: "Eswatini" },
  { code: "OTHER", label: "Other" },
];

interface Created { id: string; full_name: string; clock_no: string; }

export function AddWorkerModal({ onClose, onCreated }: {
  onClose: () => void;
  onCreated: (created: Created) => void;
}) {
  const [clockNo, setClockNo]               = useState("");
  const [fullName, setFullName]             = useState("");
  const [idNumber, setIdNumber]             = useState("");
  const [jobTitle, setJobTitle]             = useState("Boilermaker");
  const [nationality, setNationality]       = useState("ZA");
  const [emergencyName, setEmergencyName]   = useState("");
  const [emergencyNo, setEmergencyNo]       = useState("");
  const [startDate, setStartDate]           = useState("");
  const [submitted, setSubmitted]           = useState(false);

  // Live validation
  const isSouthAfrican = nationality === "ZA";
  const idError       = isSouthAfrican ? validateSaId(idNumber)   : validatePassport(idNumber);
  const idRequired    = !isSouthAfrican; // Foreign workers must have a passport
  const idMissingErr  = idRequired && !idNumber.trim() ? "Passport number is required for foreign workers." : null;
  const emergencyErr  = validateMobile(emergencyNo);
  const idLabel       = isSouthAfrican ? "SA ID number" : "Passport number";
  const idPlaceholder = isSouthAfrican ? "13 digits" : "e.g. AB1234567";

  // For SA ID, restrict input to digits at the keystroke level
  function onIdChange(v: string) {
    if (isSouthAfrican) v = v.replace(/\D/g, "").slice(0, 13);
    else                v = v.replace(/[^A-Za-z0-9]/g, "").slice(0, 12).toUpperCase();
    setIdNumber(v);
  }
  function onEmergencyChange(v: string) {
    setEmergencyNo(formatMobile(v));
  }

  const create = useMutation<Created>({
    mutationFn: () => api<Created>("/workers/", {
      method: "POST",
      body: JSON.stringify({
        clock_no: clockNo.trim(),
        full_name: fullName.trim(),
        id_number: idNumber.trim(),
        job_title: jobTitle,
        nationality,
        emergency_contact_name: emergencyName.trim(),
        emergency_contact_no: normalizeMobile(emergencyNo),
        start_date: startDate || null,
        status: "active",
      }),
    }),
    onSuccess: (worker) => {
      toast.success("Worker added", `${worker.full_name} (${worker.clock_no}) is on your roster.`);
      onCreated(worker);
    },
    onError: (e: any) => {
      const fields = e?.body?.error?.fields;
      if (fields && typeof fields === "object") {
        const first = Object.entries(fields)[0];
        if (first) {
          const [field, messages] = first;
          const msg = Array.isArray(messages) ? messages[0] : String(messages);
          toast.error(`${field}: ${msg}`);
          return;
        }
      }
      toast.error("Couldn't add worker", e?.message ?? "Try again.");
    },
  });

  const formValid = useMemo(() => {
    return (
      clockNo.trim().length > 0 &&
      fullName.trim().length > 0 &&
      !idError && !idMissingErr && !emergencyErr
    );
  }, [clockNo, fullName, idError, idMissingErr, emergencyErr]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4 overflow-y-auto"
         onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <Card className="w-full max-w-lg my-8">
        <CardHeader><h3 className="font-semibold">Add worker</h3></CardHeader>
        <CardBody className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-gray-600">Clock number *</span>
              <Input value={clockNo} onChange={e => setClockNo(e.target.value)}
                     placeholder="e.g. EK1234" className="mt-1 w-full" />
            </label>
            <label className="block">
              <span className="text-xs text-gray-600">Job title</span>
              <select value={jobTitle} onChange={e => setJobTitle(e.target.value)}
                      className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm">
                {JOB_TITLES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="text-xs text-gray-600">Full name *</span>
            <Input value={fullName} onChange={e => setFullName(e.target.value)}
                   placeholder="e.g. Jabulani Mokoena" className="mt-1 w-full" />
            <span className="text-xs text-gray-500 mt-0.5 block">
              Use the worker's full legal name as it appears on their ID and medical.
            </span>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-gray-600">Nationality</span>
              <select value={nationality} onChange={e => setNationality(e.target.value)}
                      className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm">
                {NATIONALITIES.map(n => <option key={n.code} value={n.code}>{n.label}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-gray-600">
                {idLabel}{idRequired ? " *" : ""}
              </span>
              <Input value={idNumber} onChange={e => onIdChange(e.target.value)}
                     placeholder={idPlaceholder}
                     inputMode={isSouthAfrican ? "numeric" : "text"}
                     className="mt-1 w-full font-mono text-sm" />
              {submitted && (idError || idMissingErr) && (
                <span className="text-xs text-red-600 mt-0.5 block">{idError ?? idMissingErr}</span>
              )}
            </label>
          </div>

          <label className="block">
            <span className="text-xs text-gray-600">Start date</span>
            <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
                   className="mt-1 w-full" />
          </label>

          <div className="border-t border-gray-100 pt-3">
            <p className="text-xs font-semibold text-gray-700 mb-2">Emergency contact</p>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs text-gray-600">Name</span>
                <Input value={emergencyName} onChange={e => setEmergencyName(e.target.value)}
                       placeholder="Next-of-kin name" className="mt-1 w-full" />
              </label>
              <label className="block">
                <span className="text-xs text-gray-600">Mobile</span>
                <Input value={emergencyNo} onChange={e => onEmergencyChange(e.target.value)}
                       placeholder="000 000 0000" inputMode="tel"
                       className="mt-1 w-full" />
                {submitted && emergencyErr && (
                  <span className="text-xs text-red-600 mt-0.5 block">{emergencyErr}</span>
                )}
              </label>
            </div>
          </div>

          <p className="text-xs text-gray-500 pt-2">
            Required documents will be flagged based on the job title once you upload them.
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={onClose} disabled={create.isPending}>Cancel</Button>
            <Button onClick={() => { setSubmitted(true); if (formValid) create.mutate(); }} disabled={create.isPending}>
              {create.isPending ? "Adding…" : "Add worker"}
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
