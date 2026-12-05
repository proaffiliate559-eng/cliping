// KiranaKhata login with mobile number + 4-digit PIN.
// The account password is HMAC(server pepper, phone:pin), so phones never learn it and
// PIN guessing can only happen here, where wrong tries lock the number for 15 minutes.
// Accounts first made by OTP login have no PIN until the owner sets one (has_pin = false).
import { createClient } from "npm:@supabase/supabase-js@2";

const URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const admin = createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });

const MAX_TRIES = 5;
const LOCK_MIN = 15;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

let pepper: string | null = null;
async function getPepper() {
  if (pepper) return pepper;
  const { data, error } = await admin.from("server_secrets").select("value").eq("name", "pin_pepper").single();
  if (error || !data) throw new Error("pepper missing");
  pepper = data.value as string;
  return pepper;
}

async function derivePassword(phone: string, pin: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(await getPepper()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${phone}:${pin}`));
  return "kk1-" + [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function signIn(email: string, password: string) {
  const c = createClient(URL, ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  return await c.auth.signInWithPassword({ email, password });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "method" });
  try {
    const { action, phone, pin } = await req.json();
    if (!/^[6-9]\d{9}$/.test(String(phone || ""))) return reply(400, { error: "bad_phone" });
    if (!/^\d{4}$/.test(String(pin || ""))) return reply(400, { error: "bad_pin" });
    const email = `91${phone}@phone.kiranakhata.app`;
    const password = await derivePassword(phone, pin);
    const { data: acc, error: accErr } = await admin.from("pin_accounts").select("*").eq("phone", phone).maybeSingle();
    if (accErr) throw accErr;

    if (action === "signup") {
      if (acc) return reply(409, { error: "exists" });
      let created = await admin.auth.admin.createUser({
        email, password, email_confirm: true,
        phone: `91${phone}`, phone_confirm: true,
        user_metadata: { phone: `+91${phone}` },
      });
      if (created.error) {
        // Fall back to an email-only account if the phone field is refused.
        created = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { phone: `+91${phone}` } });
      }
      if (created.error || !created.data.user) throw created.error || new Error("create failed");
      const ins = await admin.from("pin_accounts").insert({ phone, user_id: created.data.user.id, has_pin: true });
      if (ins.error) throw ins.error;
    } else if (action === "login") {
      // 200 with a flag (not 404) so the browser console stays clean for a new number.
      if (!acc) return reply(200, { error: "no_account" });
      if (acc.has_pin === false && !acc.reset_allowed) return reply(409, { error: "no_pin" });
      if (acc.locked_until && new Date(acc.locked_until) > new Date()) {
        const mins = Math.ceil((new Date(acc.locked_until).getTime() - Date.now()) / 60000);
        return reply(429, { error: "locked", minutes: mins });
      }
      if (acc.reset_allowed) {
        const up = await admin.auth.admin.updateUserById(acc.user_id, { password });
        if (up.error) throw up.error;
        await admin.from("pin_accounts").update({ reset_allowed: false, has_pin: true, failed: 0, locked_until: null }).eq("phone", phone);
      }
    } else {
      return reply(400, { error: "bad_action" });
    }

    const { data, error } = await signIn(email, password);
    if (error || !data.session) {
      if (action === "login" && acc) {
        const failed = (acc.failed || 0) + 1;
        const lock = failed >= MAX_TRIES;
        await admin.from("pin_accounts").update({
          failed: lock ? 0 : failed,
          locked_until: lock ? new Date(Date.now() + LOCK_MIN * 60000).toISOString() : null,
        }).eq("phone", phone);
        if (lock) return reply(429, { error: "locked", minutes: LOCK_MIN });
        return reply(401, { error: "wrong_pin", left: MAX_TRIES - failed });
      }
      throw error || new Error("sign in failed");
    }
    if (acc && acc.failed) await admin.from("pin_accounts").update({ failed: 0, locked_until: null }).eq("phone", phone);
    return reply(200, { access_token: data.session.access_token, refresh_token: data.session.refresh_token });
  } catch (e) {
    console.error("pin-auth", e);
    return reply(500, { error: "server" });
  }
});
