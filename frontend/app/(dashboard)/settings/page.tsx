"use client";
/**
 * Settings — notification rule editor (guide §13).
 *
 * Each DocumentType has factory-default lead days + channels. Tenants override
 * them by creating a NotificationRule for that type. This page lets the safety
 * officer:
 *   - see the effective lead-time + channel mix per doc type
 *   - flip an override on/off
 *   - edit the lead days (chips) and channels (toggles)
 */
import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, Mail, MessageCircle, Smartphone, X, Plus, Save } from "lucide-react";

import { api } from "@/lib/api";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/lib/toast-store";
import { cn } from "@/lib/utils";

interface DocType {
  id: string;
  code: string;
  name: string;
  scope: string;
  default_lead_days: number[];
}

interface Rule {
  id: string;
  document_type: string | null;
  document_type_name: string;
  document_type_code: string | null;
  lead_days: number[];
  channels: string[];
  enabled: boolean;
}

const CHANNELS = [
  { value: "email",    label: "Email",    icon: Mail },
  { value: "whatsapp", label: "WhatsApp", icon: MessageCircle },
  { value: "sms",      label: "SMS",      icon: Smartphone },
];

export default function Settings() {
  const qc = useQueryClient();

  const { data: typesResp } = useQuery<DocType[] | { results: DocType[] }>({
    queryKey: ["doc-types-all"],
    queryFn: () => api("/documents/types/"),
  });
  const types: DocType[] = Array.isArray(typesResp) ? typesResp : (typesResp?.results ?? []);

  const { data: rulesResp } = useQuery<{ results: Rule[] } | Rule[]>({
    queryKey: ["notification-rules"],
    queryFn: () => api("/notifications/rules/"),
  });
  const rules: Rule[] = Array.isArray(rulesResp) ? rulesResp : (rulesResp?.results ?? []);

  const ruleByType = new Map<string, Rule>();
  rules.forEach(r => { if (r.document_type) ruleByType.set(r.document_type, r); });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold flex items-center gap-2">
          <Bell className="h-6 w-6" /> Settings
        </h1>
        <p className="text-sm text-gray-600">
          Notification rules per document type. Defaults apply unless you create an override.
        </p>
      </div>

      <Card>
        <CardHeader>
          <h2 className="font-semibold">Notification rules</h2>
        </CardHeader>
        <CardBody>
          <div className="text-xs text-gray-500 mb-3">
            <strong>How this works.</strong> Each document type has factory-default lead times (e.g. 30 / 14 / 7 days
            before expiry) and channels (e.g. email + WhatsApp). When you override a type below, your settings replace
            the defaults for everyone in your tenant. Toggle the switch to remove the override and fall back to defaults.
          </div>

          <div className="space-y-2">
            {types.map(t => (
              <RuleRow key={t.id}
                       docType={t}
                       rule={ruleByType.get(t.id) ?? null}
                       onChanged={() => qc.invalidateQueries({ queryKey: ["notification-rules"] })} />
            ))}
            {types.length === 0 && (
              <p className="text-sm text-gray-500">No document types yet.</p>
            )}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

function RuleRow({ docType, rule, onChanged }: {
  docType: DocType;
  rule: Rule | null;
  onChanged: () => void;
}) {
  const hasOverride = !!rule;

  // Working state — starts from rule if present, else defaults
  const [leadDays, setLeadDays]     = useState<number[]>([]);
  const [channels, setChannels]     = useState<string[]>([]);
  const [enabled,  setEnabled]      = useState(true);
  const [newDay,   setNewDay]       = useState("");
  const [expanded, setExpanded]     = useState(false);

  useEffect(() => {
    setLeadDays(rule?.lead_days ?? docType.default_lead_days ?? [30, 14, 7]);
    setChannels(rule?.channels ?? ["email"]);
    setEnabled(rule?.enabled ?? true);
  }, [rule, docType]);

  const save = useMutation({
    mutationFn: () => {
      if (rule) {
        return api(`/notifications/rules/${rule.id}/`, {
          method: "PATCH",
          body: JSON.stringify({ lead_days: leadDays, channels, enabled }),
        });
      }
      return api("/notifications/rules/", {
        method: "POST",
        body: JSON.stringify({
          document_type: docType.id,
          lead_days: leadDays,
          channels,
          enabled,
        }),
      });
    },
    onSuccess: () => {
      toast.success("Rule saved", `${docType.name} alerts updated.`);
      setExpanded(false);
      onChanged();
    },
    onError: (e: any) => toast.error("Couldn't save rule", e?.message ?? "Try again."),
  });

  const remove = useMutation({
    mutationFn: () => api(`/notifications/rules/${rule!.id}/`, { method: "DELETE" }),
    onSuccess: () => {
      toast.info("Override removed", `${docType.name} now uses defaults.`);
      setExpanded(false);
      onChanged();
    },
    onError: (e: any) => toast.error("Couldn't remove rule", e?.message ?? "Try again."),
  });

  function toggleChannel(c: string) {
    setChannels(channels.includes(c)
      ? channels.filter(x => x !== c)
      : [...channels, c]);
  }
  function addLeadDay() {
    const n = parseInt(newDay);
    if (!isNaN(n) && n > 0 && !leadDays.includes(n)) {
      setLeadDays([...leadDays, n].sort((a, b) => b - a));
      setNewDay("");
    }
  }
  function removeLeadDay(d: number) {
    setLeadDays(leadDays.filter(x => x !== d));
  }

  return (
    <div className={cn("rounded-md border", hasOverride ? "border-blue-200 bg-blue-50/30" : "border-gray-200")}>
      <button onClick={() => setExpanded(!expanded)}
              className="w-full flex items-center justify-between p-3 text-left hover:bg-gray-50">
        <div>
          <div className="font-medium text-sm">{docType.name}</div>
          <div className="text-xs text-gray-500 mt-0.5">
            {hasOverride ? (
              <span className="text-blue-700">
                Override: {leadDays.join(", ")} days · {channels.join(", ") || "no channels"}
                {!enabled && " · paused"}
              </span>
            ) : (
              <span>Default: {(docType.default_lead_days ?? [30, 14, 7]).join(", ")} days · email</span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {hasOverride && (
            <span className="text-[10px] uppercase tracking-wide font-semibold text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
              Override
            </span>
          )}
          <span className="text-xs text-gray-400">{expanded ? "Close" : "Edit"}</span>
        </div>
      </button>

      {expanded && (
        <div className="border-t border-gray-200 p-3 space-y-3 bg-white rounded-b-md">
          {/* Lead days */}
          <div>
            <div className="text-xs text-gray-600 mb-1.5">Alert lead days (largest fires first)</div>
            <div className="flex flex-wrap gap-1.5">
              {leadDays.map(d => (
                <span key={d} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gray-100 text-sm">
                  {d}d
                  <button onClick={() => removeLeadDay(d)} className="text-gray-400 hover:text-red-600">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <span className="inline-flex items-center gap-1">
                <Input type="number" min={1} value={newDay} placeholder="add"
                       onChange={e => setNewDay(e.target.value)}
                       onKeyDown={e => e.key === "Enter" && addLeadDay()}
                       className="w-16 text-sm py-0" />
                <button onClick={addLeadDay} className="text-blue-600 hover:text-blue-800">
                  <Plus className="h-4 w-4" />
                </button>
              </span>
            </div>
          </div>

          {/* Channels */}
          <div>
            <div className="text-xs text-gray-600 mb-1.5">Channels</div>
            <div className="flex flex-wrap gap-2">
              {CHANNELS.map(c => {
                const Icon = c.icon;
                const on = channels.includes(c.value);
                return (
                  <button key={c.value} onClick={() => toggleChannel(c.value)}
                          className={cn(
                            "inline-flex items-center gap-1.5 px-3 py-1 rounded-md border text-sm",
                            on ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                               : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50",
                          )}>
                    <Icon className="h-3.5 w-3.5" /> {c.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Enabled toggle */}
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={enabled}
                   onChange={e => setEnabled(e.target.checked)}
                   className="h-4 w-4 rounded border-gray-300" />
            <span>Alerts enabled</span>
            {!enabled && <span className="text-xs text-gray-500">(no alerts will fire for this type)</span>}
          </label>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
            {hasOverride && (
              <Button variant="secondary" onClick={() => remove.mutate()} disabled={remove.isPending}
                      className="text-red-700 hover:bg-red-50">
                {remove.isPending ? "Removing…" : "Remove override"}
              </Button>
            )}
            <Button onClick={() => save.mutate()} disabled={save.isPending || leadDays.length === 0}>
              <Save className="h-4 w-4 mr-1" />
              {save.isPending ? "Saving…" : hasOverride ? "Save changes" : "Create override"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
