// KiranaKhata plans through Razorpay.
//   POST {action:'order', plan:'starter'|'pro'}   (with the user's Supabase JWT) -> Razorpay order for checkout
//   POST {action:'verify', order_id, payment_id, signature}                    -> checks the signature, starts the plan
//   POST ?webhook  (Razorpay webhook, event order.paid)                         -> same, if the phone closed before verify
// Keys come from Edge Function secrets: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET.
import { createClient } from "npm:@supabase/supabase-js@2";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(URL_, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });

const PLANS: Record<string, { amount: number; label: string }> = {
  starter: { amount: 49900, label: "KiranaKhata Starter (30 din)" },
  pro: { amount: 99900, label: "KiranaKhata Pro (30 din)" },
};

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

// Secrets live in Edge Function secrets; server_secrets is only a fallback for testing.
async function secret(name: string) {
  const env = Deno.env.get(name.toUpperCase());
  if (env) return env;
  const { data } = await admin.from("server_secrets").select("value").eq("name", name.toLowerCase()).maybeSingle();
  return (data?.value as string) || "";
}

async function hmacHex(key: string, msg: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function sameHex(a: string, b: string) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

async function storeFor(req: Request) {
  const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) return null;
  const { data } = await admin.auth.getUser(jwt);
  if (!data?.user) return null;
  const { data: s } = await admin.from("stores").select("id,name,phone").eq("owner_id", data.user.id).maybeSingle();
  return s ? { ...s, user: data.user } : null;
}

async function activate(orderId: string, paymentId: string) {
  const { data, error } = await admin.rpc("activate_plan", { p_order: orderId, p_payment: paymentId });
  if (error) throw error;
  return data;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "method" });
  try {
    const url = new URL(req.url);

    if (url.searchParams.has("webhook")) {
      const raw = await req.text();
      const whSecret = await secret("razorpay_webhook_secret");
      if (!whSecret) return reply(503, { error: "not_configured" });
      if (!sameHex(await hmacHex(whSecret, raw), req.headers.get("x-razorpay-signature") || "")) return reply(400, { error: "bad_signature" });
      const ev = JSON.parse(raw);
      if (ev.event === "order.paid") {
        const order = ev.payload?.order?.entity, pay = ev.payload?.payment?.entity;
        if (order?.id && pay?.id) await activate(order.id, pay.id);
      }
      return reply(200, { ok: true });
    }

    const body = await req.json();
    const keyId = await secret("razorpay_key_id");
    const keySecret = await secret("razorpay_key_secret");

    if (body.action === "order") {
      const plan = PLANS[body.plan];
      if (!plan) return reply(400, { error: "bad_plan" });
      const store = await storeFor(req);
      if (!store) return reply(401, { error: "login" });
      if (!keyId || !keySecret) return reply(503, { error: "not_configured" });
      const res = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Basic " + btoa(`${keyId}:${keySecret}`) },
        body: JSON.stringify({
          amount: plan.amount, currency: "INR",
          receipt: `kk_${store.id.slice(0, 8)}_${Date.now()}`,
          notes: { store_id: store.id, plan: body.plan },
        }),
      });
      const order = await res.json();
      if (!res.ok || !order.id) { console.error("razorpay order", order); return reply(502, { error: "gateway" }); }
      const ins = await admin.from("payments").insert({ order_id: order.id, store_id: store.id, plan: body.plan, amount: plan.amount });
      if (ins.error) throw ins.error;
      return reply(200, {
        order_id: order.id, key_id: keyId, amount: plan.amount, currency: "INR", description: plan.label,
        shop: store.name, phone: (store.user.user_metadata?.phone as string) || "",
      });
    }

    if (body.action === "verify") {
      const store = await storeFor(req);
      if (!store) return reply(401, { error: "login" });
      if (!keySecret) return reply(503, { error: "not_configured" });
      const { order_id, payment_id, signature } = body;
      const { data: pay } = await admin.from("payments").select("store_id").eq("order_id", String(order_id || "")).maybeSingle();
      if (!pay || pay.store_id !== store.id) return reply(404, { error: "unknown_order" });
      if (!sameHex(await hmacHex(keySecret, `${order_id}|${payment_id}`), String(signature || ""))) return reply(400, { error: "bad_signature" });
      return reply(200, await activate(order_id, payment_id));
    }

    return reply(400, { error: "bad_action" });
  } catch (e) {
    console.error("billing", e);
    return reply(500, { error: "server" });
  }
});
