"use client";

import { useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { inputCls } from "./fields";

export function PasswordForm() {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.length < 10) return setMsg({ ok: false, text: "Use at least 10 characters." });
    if (pw !== pw2) return setMsg({ ok: false, text: "The passwords do not match." });
    setBusy(true);
    const { error } = await supabaseBrowser().auth.updateUser({ password: pw });
    setBusy(false);
    setMsg(error ? { ok: false, text: error.message } : { ok: true, text: "Password updated." });
    if (!error) { setPw(""); setPw2(""); }
  };

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-sm md:p-6">
      <h2 className="text-lg font-bold">Change password</h2>
      <label className="grid gap-1 text-sm font-semibold">New password
        <input type="password" autoComplete="new-password" required minLength={10} className={inputCls} value={pw} onChange={(e) => setPw(e.target.value)} />
      </label>
      <label className="grid gap-1 text-sm font-semibold">Repeat new password
        <input type="password" autoComplete="new-password" required className={inputCls} value={pw2} onChange={(e) => setPw2(e.target.value)} />
      </label>
      {msg && <p className={`text-sm ${msg.ok ? "text-success" : "text-alert"}`} role="status">{msg.text}</p>}
      <button disabled={busy} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-orange px-5 font-bold text-white disabled:opacity-60 sm:w-fit">
        {busy ? <Loader2 className="size-5 animate-spin" /> : <KeyRound className="size-5" />} Update password
      </button>
    </form>
  );
}
