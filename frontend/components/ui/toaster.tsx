"use client";
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from "lucide-react";
import { useToastStore, ToastTone } from "@/lib/toast-store";
import { cn } from "@/lib/utils";

const config: Record<ToastTone, { icon: any; bar: string; chip: string }> = {
  success: { icon: CheckCircle2,  bar: "border-l-emerald-500", chip: "text-emerald-600" },
  info:    { icon: Info,           bar: "border-l-blue-500",    chip: "text-blue-600" },
  warning: { icon: AlertTriangle,  bar: "border-l-amber-500",   chip: "text-amber-600" },
  error:   { icon: AlertCircle,    bar: "border-l-red-500",     chip: "text-red-600" },
};

export function Toaster() {
  const { toasts, dismiss } = useToastStore();

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-full">
      {toasts.map((t) => {
        const c = config[t.tone];
        const Icon = c.icon;
        return (
          <div key={t.id}
               role="status"
               className={cn(
                 "rounded-md bg-white shadow-lg border border-gray-200 border-l-4 p-3",
                 "animate-in slide-in-from-right-4 duration-200",
                 c.bar,
               )}>
            <div className="flex items-start gap-3">
              <Icon className={cn("h-5 w-5 mt-0.5 shrink-0", c.chip)} />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-gray-900">{t.message}</div>
                {t.description && (
                  <div className="text-xs text-gray-600 mt-0.5">{t.description}</div>
                )}
              </div>
              <button onClick={() => dismiss(t.id)}
                      className="text-gray-400 hover:text-gray-600 shrink-0"
                      aria-label="Dismiss">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
