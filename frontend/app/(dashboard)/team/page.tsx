"use client";
/**
 * Team management — Company Admin only.
 * List, invite, role-edit, disable. We never hard-delete users (audit log integrity).
 */
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { UserPlus, Users, ShieldAlert, KeyRound, UserX, UserCheck } from "lucide-react";

import { api } from "@/lib/api";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/lib/toast-store";
import { cn } from "@/lib/utils";

interface TeamUser {
  id: string;
  email: string;
  full_name: string;
  mobile: string;
  roles: string[];
  is_active: boolean;
  is_disabled: boolean;
  last_login_at: string | null;
  date_joined: string | null;
}

interface Me {
  id: string;
  email: string;
  full_name: string;
  roles: string[];
}

const ROLE_OPTIONS = [
  { value: "company_admin",    label: "Company Admin",    desc: "Full access + manages team" },
  { value: "safety_officer",   label: "Safety Officer",   desc: "Day-to-day compliance work" },
  { value: "site_manager",     label: "Site Manager",     desc: "Same access as Company Admin" },
  { value: "site_rep",         label: "Site Rep (REP)",   desc: "On-site representative" },
  { value: "supervisor",       label: "Supervisor",       desc: "Permits only — limited to their crew" },
  { value: "principal_viewer", label: "Principal Viewer", desc: "Read-only oversight (placeholder — no UI yet)" },
  { value: "auditor",          label: "Auditor",          desc: "Read-only + audit log (placeholder)" },
];

function formatRole(r: string) {
  return r.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

function formatRelative(iso: string | null): string {
  if (!iso) return "Never";
  const ms = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(ms / 60000);
  if (mins < 1)   return "Just now";
  if (mins < 60)  return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)   return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30)  return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

// ───────── Invite modal ─────────
function InviteModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [email, setEmail]       = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [roles, setRoles]       = useState<string[]>(["safety_officer"]);

  const create = useMutation({
    mutationFn: () => api("/auth/team/", {
      method: "POST",
      body: JSON.stringify({ email: email.trim(), full_name: fullName.trim(), password, roles }),
    }),
    onSuccess: () => {
      toast.success("Teammate added", `${fullName} can now log in.`);
      onCreated();
    },
    onError: (e: any) => {
      const fields = e?.body?.error?.fields;
      const msg = fields ? Object.values(fields).flat().join(", ") : (e?.message ?? "Try again.");
      toast.error("Couldn't add teammate", msg);
    },
  });

  function genPassword() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
    let p = "";
    for (let i = 0; i < 16; i++) p += chars[Math.floor(Math.random() * chars.length)];
    setPassword(p);
  }

  function toggleRole(r: string) {
    setRoles(prev => prev.includes(r) ? prev.filter(x => x !== r) : [...prev, r]);
  }

  const valid = email.trim() && fullName.trim() && password.length >= 12 && roles.length > 0;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4 overflow-y-auto"
         onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <Card className="w-full max-w-md my-8">
        <CardHeader><h3 className="font-semibold">Invite a teammate</h3></CardHeader>
        <CardBody className="space-y-3">
          <label className="block">
            <span className="text-xs text-gray-600">Full name *</span>
            <Input value={fullName} onChange={e => setFullName(e.target.value)}
                   placeholder="e.g. Lerato Khumalo" className="mt-1 w-full" />
          </label>
          <label className="block">
            <span className="text-xs text-gray-600">Work email *</span>
            <Input type="email" value={email} onChange={e => setEmail(e.target.value)}
                   placeholder="lerato@yourcompany.co.za" className="mt-1 w-full" />
          </label>

          <div className="block">
            <span className="text-xs text-gray-600">Initial password * (12+ chars)</span>
            <div className="flex gap-2 mt-1">
              <Input value={password} onChange={e => setPassword(e.target.value)}
                     placeholder="Generate or enter manually"
                     className="flex-1 font-mono text-sm" />
              <Button type="button" variant="secondary" onClick={genPassword}>Generate</Button>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Share this password with them privately. They can change it later.
            </p>
          </div>

          <div>
            <span className="text-xs text-gray-600">Roles * (at least one)</span>
            <div className="mt-1 space-y-1.5">
              {ROLE_OPTIONS.map(r => (
                <label key={r.value} className="flex items-start gap-2 cursor-pointer">
                  <input type="checkbox"
                         checked={roles.includes(r.value)}
                         onChange={() => toggleRole(r.value)}
                         className="mt-0.5" />
                  <div>
                    <div className="text-sm font-medium">{r.label}</div>
                    <div className="text-xs text-gray-500">{r.desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={onClose} disabled={create.isPending}>Cancel</Button>
            <Button onClick={() => create.mutate()} disabled={!valid || create.isPending}>
              {create.isPending ? "Adding…" : "Add teammate"}
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

// ───────── Role-edit modal ─────────
function RolesModal({ user, onClose, onSaved }: {
  user: TeamUser;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [roles, setRoles] = useState<string[]>(user.roles);
  const update = useMutation({
    mutationFn: () => api(`/auth/team/${user.id}/`, {
      method: "PATCH",
      body: JSON.stringify({ roles }),
    }),
    onSuccess: () => { toast.success("Roles updated"); onSaved(); },
    onError: (e: any) => toast.error("Couldn't update", e?.body?.error?.message ?? e?.message),
  });

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4"
         onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <Card className="w-full max-w-sm">
        <CardHeader><h3 className="font-semibold">Edit roles for {user.full_name}</h3></CardHeader>
        <CardBody className="space-y-3">
          <div className="space-y-1.5">
            {ROLE_OPTIONS.map(r => (
              <label key={r.value} className="flex items-start gap-2 cursor-pointer">
                <input type="checkbox" checked={roles.includes(r.value)}
                       onChange={() => setRoles(prev => prev.includes(r.value)
                         ? prev.filter(x => x !== r.value) : [...prev, r.value])}
                       className="mt-0.5" />
                <div>
                  <div className="text-sm font-medium">{r.label}</div>
                  <div className="text-xs text-gray-500">{r.desc}</div>
                </div>
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={onClose} disabled={update.isPending}>Cancel</Button>
            <Button onClick={() => update.mutate()} disabled={roles.length === 0 || update.isPending}>
              {update.isPending ? "Saving…" : "Save"}
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

// ───────── Reset password modal ─────────
function ResetPwModal({ user, onClose }: { user: TeamUser; onClose: () => void }) {
  const [pw, setPw] = useState("");
  const reset = useMutation({
    mutationFn: () => api(`/auth/team/${user.id}/reset_password/`, {
      method: "POST", body: JSON.stringify({ password: pw }),
    }),
    onSuccess: () => { toast.success("Password reset", `Share new password with ${user.full_name}.`); onClose(); },
    onError: (e: any) => toast.error("Couldn't reset", e?.body?.error?.message ?? e?.message),
  });
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4"
         onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <Card className="w-full max-w-sm">
        <CardHeader><h3 className="font-semibold">Reset password for {user.full_name}</h3></CardHeader>
        <CardBody className="space-y-3">
          <label className="block">
            <span className="text-xs text-gray-600">New password (12+ chars)</span>
            <Input value={pw} onChange={e => setPw(e.target.value)}
                   className="mt-1 w-full font-mono text-sm" />
          </label>
          <p className="text-xs text-gray-500">
            Share the new password with them privately — they can change it after login.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={onClose} disabled={reset.isPending}>Cancel</Button>
            <Button onClick={() => reset.mutate()} disabled={pw.length < 12 || reset.isPending}>
              {reset.isPending ? "Saving…" : "Set password"}
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

// ───────── Main page ─────────
export default function TeamPage() {
  const qc = useQueryClient();
  const [inviting, setInviting]     = useState(false);
  const [editing, setEditing]       = useState<TeamUser | null>(null);
  const [resetting, setResetting]   = useState<TeamUser | null>(null);
  const [confirmDisable, setConfirmDisable] = useState<TeamUser | null>(null);

  const { data: me } = useQuery<Me>({ queryKey: ["auth", "me"], queryFn: () => api("/auth/me/") });
  // Mirrors backend IsCompanyAdmin — Company Admin OR Site Manager.
  const isAdmin = me?.roles?.some(r => r === "company_admin" || r === "site_manager");

  const { data, isLoading, error } = useQuery<TeamUser[]>({
    queryKey: ["team-users"],
    queryFn: () => api("/auth/team/"),
    enabled: !!isAdmin,
  });

  const toggleActive = useMutation({
    mutationFn: (u: TeamUser) => api(`/auth/team/${u.id}/`, {
      method: "PATCH",
      body: JSON.stringify({ is_active: !u.is_active }),
    }),
    onSuccess: (_, u) => {
      toast.success(u.is_active ? "User disabled" : "User re-enabled");
      qc.invalidateQueries({ queryKey: ["team-users"] });
      setConfirmDisable(null);
    },
    onError: (e: any) => toast.error("Couldn't update", e?.body?.error?.message ?? e?.message),
  });

  if (!me) return <p className="text-gray-500">Loading…</p>;
  if (!isAdmin) {
    return (
      <Card>
        <CardBody className="py-10 text-center">
          <ShieldAlert className="h-8 w-8 mx-auto text-gray-400 mb-2" />
          <p className="text-sm font-medium">Company Admin only</p>
          <p className="text-xs text-gray-500 mt-1">
            Ask a Company Admin to manage team members.
          </p>
        </CardBody>
      </Card>
    );
  }

  const users = data ?? [];
  const activeCount = users.filter(u => u.is_active).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Team</h1>
          <p className="text-sm text-gray-600">
            {activeCount} of {users.length} active. Only your office staff should have access.
          </p>
        </div>
        <Button onClick={() => setInviting(true)}>
          <UserPlus className="h-4 w-4 mr-1" /> Invite teammate
        </Button>
      </div>

      <Card>
        <CardHeader>
          <h2 className="font-semibold flex items-center gap-2">
            <Users className="h-4 w-4" /> Office staff with platform access
          </h2>
        </CardHeader>
        <CardBody>
          {isLoading ? (
            <p className="text-sm text-gray-500">Loading…</p>
          ) : error ? (
            <p className="text-sm text-red-600">Couldn't load team.</p>
          ) : users.length === 0 ? (
            <p className="text-sm text-gray-500">Just you so far. Invite a teammate above.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-xs text-gray-500 uppercase">
                <tr>
                  <th className="text-left py-1">Name</th>
                  <th className="text-left py-1">Roles</th>
                  <th className="text-left py-1">Last seen</th>
                  <th className="text-left py-1">Status</th>
                  <th className="text-right py-1"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map(u => (
                  <tr key={u.id} className={cn(!u.is_active && "opacity-60")}>
                    <td className="py-2">
                      <div className="font-medium">
                        {u.full_name} {u.id === me.id && <span className="text-xs text-gray-400">(you)</span>}
                      </div>
                      <div className="text-xs text-gray-500">{u.email}</div>
                    </td>
                    <td className="py-2">
                      <div className="flex flex-wrap gap-1">
                        {u.roles.map(r => (
                          <span key={r} className="text-xs px-1.5 py-0.5 rounded bg-gray-100 text-gray-700">
                            {formatRole(r)}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-2 text-gray-600">{formatRelative(u.last_login_at)}</td>
                    <td className="py-2">
                      <span className={cn("text-xs px-2 py-0.5 rounded",
                        u.is_active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-600")}>
                        {u.is_active ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td className="py-2 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => setEditing(u)}
                                className="text-xs px-2 py-1 rounded hover:bg-gray-100 text-gray-700"
                                title="Edit roles">Roles</button>
                        <button onClick={() => setResetting(u)}
                                className="text-xs px-2 py-1 rounded hover:bg-gray-100 text-gray-700 inline-flex items-center gap-1"
                                title="Reset password">
                          <KeyRound className="h-3 w-3" /> Reset
                        </button>
                        {u.id !== me.id && (
                          u.is_active ? (
                            <button onClick={() => setConfirmDisable(u)}
                                    className="text-xs px-2 py-1 rounded hover:bg-red-50 text-red-700 inline-flex items-center gap-1">
                              <UserX className="h-3 w-3" /> Disable
                            </button>
                          ) : (
                            <button onClick={() => toggleActive.mutate(u)}
                                    className="text-xs px-2 py-1 rounded hover:bg-emerald-50 text-emerald-700 inline-flex items-center gap-1">
                              <UserCheck className="h-3 w-3" /> Enable
                            </button>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardBody className="text-xs text-gray-500 leading-relaxed">
          <strong className="text-gray-700">Why no field workers here:</strong> the people on this list
          are <em>office staff who manage compliance</em>. Your boilermakers, welders and riggers stay as
          worker records — they don't log in.
          <br /><br />
          <strong className="text-gray-700">Audit trail:</strong> every change made by anyone above is
          logged with their name. Open the <a href="/audit" className="text-blue-600 hover:underline">Audit log</a> to see who did what.
        </CardBody>
      </Card>

      {inviting && (
        <InviteModal
          onClose={() => setInviting(false)}
          onCreated={() => {
            setInviting(false);
            qc.invalidateQueries({ queryKey: ["team-users"] });
          }}
        />
      )}
      {editing && (
        <RolesModal
          user={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); qc.invalidateQueries({ queryKey: ["team-users"] }); }}
        />
      )}
      {resetting && (
        <ResetPwModal user={resetting} onClose={() => setResetting(null)} />
      )}

      <ConfirmDialog
        open={!!confirmDisable}
        title={`Disable ${confirmDisable?.full_name ?? "user"}?`}
        description={
          <>
            <p>They lose access immediately. Their past changes stay in the audit log.</p>
            <p className="mt-2 text-xs text-gray-500">You can re-enable them any time.</p>
          </>
        }
        confirmLabel="Disable user"
        destructive
        pending={toggleActive.isPending}
        onCancel={() => setConfirmDisable(null)}
        onConfirm={() => confirmDisable && toggleActive.mutate(confirmDisable)}
      />
    </div>
  );
}
