// KiranaKhata login with SMS OTP. Firebase sends and checks the OTP on the phone;
// this function checks the Firebase ID token it produced and opens the Supabase
// account for the same mobile number (the one PIN login uses), so data stays in one place.
//
// POST { idToken }            -> session for that number (account is made on first login)
// POST { idToken, newPin }    -> same, and the number's PIN becomes newPin ("PIN bhool gaye")
import { createClient } from "npm:@supabase/supabase-js@2";
import { createRemoteJWKSet, jwtVerify } from "npm:jose@5";

const URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const admin = createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
const anonClient = () => createClient(URL, ANON, { auth: { persistSession: false, autoRefreshToken: false } });

const JWKS = createRemoteJWKSet(new globalThis.URL(
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
));
const MAX_AGE_SEC = 10 * 60; // the OTP must have been entered in the last 10 minutes

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const cache: Record<string, string> = {};
async function secret(name: string) {
  if (cache[name]) return cache[name];
  const { data } = await admin.from("server_secrets").select("value").eq("name", name).maybeSingle();
  if (!data?.value) throw new Error(`${name} missing`);
  return (cache[name] = data.value as string);
}

async function derivePassword(phone: string, pin: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(await secret("pin_pepper")), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${phone}:${pin}`));
  return "kk1-" + [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function phoneFromToken(idToken: string) {
  let projectId: string;
  try { projectId = await secret("firebase_project_id"); } catch { return { error: "not_configured" }; }
  try {
    const { payload } = await jwtVerify(idToken, JWKS, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
      algorithms: ["RS256"],
    });
    const authTime = Number(payload.auth_time || 0);
    if (!authTime || Date.now() / 1000 - authTime > MAX_AGE_SEC) return { error: "stale" };
    const m = /^\+91([6-9]\d{9})$/.exec(String(payload.phone_number || ""));
    if (!m) return { error: "bad_phone" };
    return { phone: m[1] };
  } catch (_e) {
    return { error: "bad_token" };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "method" });
  try {
    const { idToken, newPin } = await req.json();
    if (typeof idToken !== "string" || idToken.length < 100) return reply(400, { error: "bad_token" });
    if (newPin != null && !/^\d{4}$/.test(String(newPin))) return reply(400, { error: "bad_pin" });

    const v = await phoneFromToken(idToken);
    if (v.error) return reply(v.error === "not_configured" ? 503 : 401, { error: v.error });
    const phone = v.phone!;
    const email = `91${phone}@phone.kiranakhata.app`;

    let { data: acc, error: accErr } = await admin.from("pin_accounts").select("*").eq("phone", phone).maybeSingle();
    if (accErr) throw accErr;
    const isNew = !acc;
    if (!acc) {
      // First login with this number: make the account. Without a PIN its password is random.
      const password = newPin ? await derivePassword(phone, String(newPin)) : "kkr-" + crypto.randomUUID() + crypto.randomUUID();
      let created = await admin.auth.admin.createUser({
        email, password, email_confirm: true, phone: `91${phone}`, phone_confirm: true,
        user_metadata: { phone: `+91${phone}` },
      });
      if (created.error) created = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { phone: `+91${phone}` } });
      if (created.error || !created.data.user) throw created.error || new Error("create failed");
      const ins = await admin.from("pin_accounts").insert({ phone, user_id: created.data.user.id, has_pin: !!newPin }).select().single();
      if (ins.error) throw ins.error;
      acc = ins.data;
    } else if (newPin) {
      const up = await admin.auth.admin.updateUserById(acc.user_id, { password: await derivePassword(phone, String(newPin)) });
      if (up.error) throw up.error;
    }
    await admin.from("pin_accounts").update({
      last_otp_at: new Date().toISOString(),
      ...(newPin ? { has_pin: true, failed: 0, locked_until: null, reset_allowed: false } : {}),
    }).eq("phone", phone);

    // Open a session without touching the PIN password: a one-time magic-link token, used here.
    const link = await admin.auth.admin.generateLink({ type: "magiclink", email });
    if (link.error || !link.data?.properties?.hashed_token) throw link.error || new Error("link failed");
    const { data, error } = await anonClient().auth.verifyOtp({ token_hash: link.data.properties.hashed_token, type: "magiclink" });
    if (error || !data.session) throw error || new Error("session failed");
    return reply(200, {
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      phone, new_account: isNew, has_pin: !!(newPin || acc.has_pin),
    });
  } catch (e) {
    console.error("otp-auth", e);
    return reply(500, { error: "server" });
  }
});
