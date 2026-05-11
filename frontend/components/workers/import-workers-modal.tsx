"use client";
import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Upload, Download, CheckCircle } from "lucide-react";

import { api } from "@/lib/api";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast-store";

const TEMPLATE_HEADERS = "clock_no,full_name,id_number,job_title,nationality,start_date";
const TEMPLATE_EXAMPLE = "EK2001,John Doe,8001015009087,Boilermaker,ZA,2024-01-15";

function downloadTemplate() {
  const csv = `${TEMPLATE_HEADERS}\n${TEMPLATE_EXAMPLE}\n`;
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "workers_import_template.csv";
  a.click(); URL.revokeObjectURL(url);
}

export function ImportWorkersModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);

  const doImport = useMutation<{ created: number }>({
    mutationFn: () => {
      if (!file) throw new Error("No file selected");
      const fd = new FormData();
      fd.append("file", file);
      return api<{ created: number }>("/workers/import/", { method: "POST", body: fd });
    },
    onSuccess: ({ created }) => {
      toast.success("Import complete", `${created} worker${created !== 1 ? "s" : ""} added to your roster.`);
      qc.invalidateQueries({ queryKey: ["workers"] });
      onClose();
    },
    onError: (e: any) => toast.error("Import failed", e?.message ?? "Check your CSV and try again."),
  });

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4 overflow-y-auto"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <Card className="w-full max-w-md my-8">
        <CardHeader>
          <h3 className="font-semibold">Import workers from CSV</h3>
        </CardHeader>
        <CardBody className="space-y-4">

          {/* Template download */}
          <div className="rounded-md bg-blue-50 border border-blue-200 p-3 flex items-start gap-3">
            <Download className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
            <div className="text-sm text-blue-800">
              <p className="font-medium">Step 1 — download the template</p>
              <p className="text-xs mt-0.5 text-blue-600">
                Required columns: <code className="font-mono">clock_no</code>, <code className="font-mono">full_name</code>.
                Optional: <code className="font-mono">id_number</code>, <code className="font-mono">job_title</code>, <code className="font-mono">nationality</code>, <code className="font-mono">start_date</code>.
              </p>
              <button
                onClick={downloadTemplate}
                className="mt-1 text-blue-700 font-medium underline text-xs hover:text-blue-900"
              >
                Download template.csv
              </button>
            </div>
          </div>

          {/* File picker */}
          <div>
            <p className="text-xs text-gray-600 mb-1 font-medium">Step 2 — upload your filled CSV</p>
            <div
              className="border-2 border-dashed border-gray-300 rounded-md p-6 text-center cursor-pointer hover:border-gray-400 transition-colors"
              onClick={() => fileRef.current?.click()}
            >
              {fileName ? (
                <div className="flex items-center justify-center gap-2 text-sm text-gray-700">
                  <CheckCircle className="h-4 w-4 text-emerald-600" />
                  {fileName}
                </div>
              ) : (
                <>
                  <Upload className="h-6 w-6 mx-auto text-gray-400 mb-2" />
                  <p className="text-sm text-gray-500">Click to choose a CSV file</p>
                </>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                setFile(f);
                setFileName(f?.name ?? null);
              }}
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" onClick={onClose} disabled={doImport.isPending}>Cancel</Button>
            <Button
              onClick={() => doImport.mutate()}
              disabled={!file || doImport.isPending}
            >
              {doImport.isPending ? "Importing…" : "Import"}
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
