"use client";

import { useState } from "react";
import { Loader2, LogIn } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { inputCls } from "@/components/admin/fields";

export function LoginForm({ next, initialError }: { next: string; initialError?: string }) {
  const [mode, setMode] = useState<"login" | "reset">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(
    initialError ? { ok: false, text: "That link has expired or is invalid. Please try again." } : null,
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const sb = supabaseBrowser();
    if (mode === "login") {
      const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        setMsg({ ok: false, text: error.message === "Invalid login credentials" ? "Wrong email or password." : error.message });
        setBusy(false);
        return;
      }
      window.location.assign(next); // full load so the server sees the new session cookie
      return;
    }
    const redirectTo = `${window.location.origin}/admin/auth/callback?next=/admin/account`;
    const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo });
    setMsg(error ? { ok: false, text: error.message } : { ok: true, text: "If that email has an account, a reset link is on its way." });
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="rounded-2xl border border-charcoal/10 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-extrabold">{mode === "login" ? "Sign in" : "Reset password"}</h1>
      <div className="mt-5 grid gap-4">
        <label className="grid gap-1 text-sm font-semibold">
          Email
          <input type="email" required autoComplete="username" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {mode === "login" && (
          <label className="grid gap-1 text-sm font-semibold">
            Password
            <input type="password" required autoComplete="current-password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
        )}
        {msg && <p className={`text-sm ${msg.ok ? "text-success" : "text-alert"}`} role="alert">{msg.text}</p>}
        <button disabled={busy} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-orange font-bold text-white disabled:opacity-60">
          {busy ? <Loader2 className="size-5 animate-spin" /> : <LogIn className="size-5" />}
          {mode === "login" ? "Sign in" : "Send reset link"}
        </button>
        <button type="button" onClick={() => { setMode(mode === "login" ? "reset" : "login"); setMsg(null); }}
          className="text-sm font-semibold text-muted underline-offset-4 hover:underline">
          {mode === "login" ? "Forgot password?" : "Back to sign in"}
        </button>
      </div>
    </form>
  );
}
