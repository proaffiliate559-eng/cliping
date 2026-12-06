"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Btn } from "@/components/ui";
import { waLink } from "@/lib/site";

// No backend yet: messages are handed to WhatsApp. Swap `submit` for an API call when one exists.
export function ContactForm({ whatsapp }: { whatsapp: string }) {
  const [f, setF] = useState({ name: "", phone: "", email: "", message: "" });
  const [err, setErr] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setF((v) => ({ ...v, [k]: e.target.value }));
    setErr((v) => ({ ...v, [k]: "" }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!f.name.trim()) er.name = "Please enter your name.";
    if (!/^(\+?91)?[6-9]\d{9}$/.test(f.phone.replace(/[\s-]/g, ""))) er.phone = "Enter a valid 10-digit mobile number.";
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) er.email = "Enter a valid email address.";
    if (f.message.trim().length < 5) er.message = "Please write a short message.";
    setErr(er);
    if (Object.values(er).some(Boolean)) return;
    const text = `Website enquiry\nName: ${f.name}\nPhone: ${f.phone}${f.email ? `\nEmail: ${f.email}` : ""}\n\n${f.message}`;
    window.open(waLink(whatsapp, text), "_blank", "noopener");
    setDone(true);
  };

  if (done) {
    return (
      <div className="rounded-[24px] bg-white p-8 text-center shadow-soft">
        <CheckCircle2 className="mx-auto size-14 text-success" strokeWidth={1.6} />
        <h3 className="mt-4 text-xl font-semibold">Thanks, {f.name.split(" ")[0]}!</h3>
        <p className="mt-2 text-charcoal/70">Your message is ready in WhatsApp. Hit send and we&apos;ll reply soon.</p>
        <Btn variant="secondary" className="mt-6" onClick={() => { setDone(false); setF({ name: "", phone: "", email: "", message: "" }); }}>Send another</Btn>
      </div>
    );
  }

  const field = (k: keyof typeof f, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      <input className="field" value={f[k]} onChange={set(k)} aria-invalid={!!err[k]} {...props} />
      {err[k] && <span className="mt-1.5 block text-sm text-alert" role="alert">{err[k]}</span>}
    </label>
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 rounded-[24px] bg-white p-6 shadow-soft md:p-8 sm:grid-cols-2">
      {field("name", "Name", { autoComplete: "name", placeholder: "Your name" })}
      {field("phone", "Phone", { type: "tel", inputMode: "tel", autoComplete: "tel", placeholder: "98xxx xxxxx" })}
      <div className="sm:col-span-2">{field("email", "Email (optional)", { type: "email", autoComplete: "email", placeholder: "you@example.com" })}</div>
      <label className="block sm:col-span-2">
        <span className="mb-1.5 block text-sm font-semibold">Message</span>
        <textarea className="field min-h-32" value={f.message} onChange={set("message")} placeholder="How can we help?" aria-invalid={!!err.message} />
        {err.message && <span className="mt-1.5 block text-sm text-alert" role="alert">{err.message}</span>}
      </label>
      <Btn type="submit" arrow size="lg" className="sm:col-span-2 sm:justify-self-start">Send message</Btn>
    </form>
  );
}
