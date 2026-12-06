"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2, UserPlus } from "lucide-react";
import { addMember, removeMember, setMemberRole, type ActionResult, type Member } from "@/app/admin/actions";
import type { Role } from "@/lib/admin/auth";
import { inputCls } from "./fields";

const ROLES: { value: Role; label: string }[] = [
  { value: "editor", label: "Editor: edit & save drafts, upload images" },
  { value: "admin", label: "Admin: also publish, delete images, manage team" },
];

export function TeamManager({ members, me }: { members: Member[]; me: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("editor");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<ActionResult>, after?: () => void) => start(async () => {
    const r = await fn();
    setMsg(r.ok ? { ok: true, text: r.message ?? "Done" } : { ok: false, text: r.error });
    if (r.ok) after?.();
    router.refresh();
  });

  return (
    <div className="grid gap-5">
      <form className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-sm md:p-6"
        onSubmit={(e) => { e.preventDefault(); run(() => addMember(email, role), () => setEmail("")); }}>
        <h2 className="text-lg font-bold">Add a team member</h2>
        <p className="mt-0.5 text-sm text-muted">First create their login in Supabase (Authentication → Users → Add user), then add their email here.</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <input type="email" required placeholder="name@example.com" aria-label="Email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} />
          <select aria-label="Role" className={inputCls} value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {ROLES.map((r) => <option key={r.value} value={r.value}>{r.value === "admin" ? "Admin" : "Editor"}</option>)}
          </select>
          <button disabled={pending} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-orange px-5 font-bold text-white disabled:opacity-60">
            {pending ? <Loader2 className="size-5 animate-spin" /> : <UserPlus className="size-5" />} Add
          </button>
        </div>
        {msg && <p className={`mt-3 text-sm ${msg.ok ? "text-success" : "text-alert"}`} role="status">{msg.text}</p>}
        <ul className="mt-3 space-y-0.5 text-xs text-muted">{ROLES.map((r) => <li key={r.value}>{r.label}</li>)}</ul>
      </form>

      <ul className="divide-y divide-charcoal/10 overflow-hidden rounded-2xl border border-charcoal/10 bg-white shadow-sm">
        {members.map((m) => (
          <li key={m.user_id} className="flex flex-wrap items-center gap-3 p-4">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{m.email}{m.user_id === me && <span className="ml-2 text-xs font-normal text-muted">(you)</span>}</span>
              <span className="text-xs text-muted">Added {new Date(m.created_at).toLocaleDateString("en-IN")}</span>
            </span>
            <select aria-label={`Role for ${m.email}`} className={`${inputCls} w-auto py-2`} value={m.role} disabled={pending}
              onChange={(e) => run(() => setMemberRole(m.user_id, e.target.value as Role))}>
              <option value="editor">Editor</option>
              <option value="admin">Admin</option>
            </select>
            <button type="button" disabled={pending} aria-label={`Remove ${m.email}`}
              onClick={() => confirm(`Remove CMS access for ${m.email}?`) && run(() => removeMember(m.user_id))}
              className="grid size-10 place-items-center rounded-lg border border-alert/30 text-alert disabled:opacity-40"><Trash2 className="size-4" /></button>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted">There must always be at least one admin. Removing access does not delete the Supabase login.</p>
    </div>
  );
}
