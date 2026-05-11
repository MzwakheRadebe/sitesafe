"use client";
import { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface Props {
  open: boolean;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Replaces the browser-native window.confirm with an app-styled modal.
 * Used for any destructive action so the messaging is specific (guide §11
 * — "error messages tell you what to do, not what failed").
 */
export function ConfirmDialog({
  open, title, description,
  confirmLabel = "Confirm", cancelLabel = "Cancel",
  destructive = false, pending = false,
  onConfirm, onCancel,
}: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4"
         onClick={(e) => { if (e.target === e.currentTarget && !pending) onCancel(); }}>
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-start gap-3">
            {destructive && (
              <div className="h-9 w-9 rounded-full bg-red-100 grid place-items-center shrink-0">
                <AlertTriangle className="h-5 w-5 text-red-600" />
              </div>
            )}
            <div>
              <h3 className="font-semibold">{title}</h3>
              {description && (
                <div className="mt-1 text-sm text-gray-600">{description}</div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardBody>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onCancel} disabled={pending}>
              {cancelLabel}
            </Button>
            <Button onClick={onConfirm} disabled={pending}
              className={destructive ? "bg-red-600 hover:bg-red-700 text-white" : undefined}>
              {pending ? "Working…" : confirmLabel}
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
