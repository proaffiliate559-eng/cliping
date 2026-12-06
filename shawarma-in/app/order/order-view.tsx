"use client";

import { useState } from "react";
import { Bike, CheckCircle2, ShoppingBag, Store, Trash2 } from "lucide-react";
import { useCart } from "@/lib/cart";
import { inr, waLink } from "@/lib/site";
import { useContent } from "@/lib/content/context";
import { FoodImage } from "@/components/food-art";
import { QtyStepper } from "@/components/add-button";
import { Btn } from "@/components/ui";
import { WhatsAppIcon } from "@/components/icons";

type Mode = "delivery" | "pickup";
type Errors = Partial<Record<"name" | "phone" | "address", string>>;

export function OrderView() {
  const cart = useCart();
  const { settings: SITE } = useContent();
  const [mode, setMode] = useState<Mode>("delivery");
  const [form, setForm] = useState({ name: "", phone: "", address: "", notes: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Errors = {};
    if (!form.name.trim()) er.name = "Please enter your name.";
    if (!/^(\+?91)?[6-9]\d{9}$/.test(form.phone.replace(/[\s-]/g, ""))) er.phone = "Enter a valid 10-digit mobile number.";
    if (mode === "delivery" && form.address.trim().length < 8) er.address = "Please add your full delivery address.";
    setErrors(er);
    if (Object.keys(er).length) return;

    const lines = cart.lines.map((l) => `• ${l.qty} × ${l.item.name}: ${inr(l.qty * l.item.price)}`).join("\n");
    const msg = [
      `New order: ${SITE.name}`,
      `Type: ${mode === "delivery" ? "Delivery" : "Pickup"}`,
      `Name: ${form.name.trim()}`,
      `Phone: ${form.phone.trim()}`,
      mode === "delivery" ? `Address: ${form.address.trim()}` : null,
      "",
      lines,
      "",
      `Total: ${inr(cart.total)}`,
      form.notes.trim() ? `Notes: ${form.notes.trim()}` : null,
    ].filter((x) => x !== null).join("\n");

    window.open(waLink(SITE.whatsapp, msg), "_blank", "noopener");
    cart.clear();
    setSent(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (sent) {
    return (
      <div className="container-x py-14 md:py-20">
        <div className="mx-auto max-w-lg rounded-[24px] bg-white p-8 text-center shadow-soft md:p-12">
          <CheckCircle2 className="mx-auto size-16 text-success" strokeWidth={1.6} />
          <h2 className="h2 mt-4">Almost there!</h2>
          <p className="mt-2 text-charcoal/75">We&apos;ve opened WhatsApp with your order. Tap <strong>Send</strong> to confirm and we&apos;ll reply with your order time.</p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Btn href="/menu" arrow>Order more</Btn>
            <Btn href="/" variant="secondary">Back home</Btn>
          </div>
        </div>
      </div>
    );
  }

  if (!cart.ready) return <div className="container-x min-h-[50vh] py-16" aria-busy="true" />;

  if (cart.count === 0) {
    return (
      <div className="container-x py-14 md:py-20">
        <div className="mx-auto max-w-lg rounded-[24px] bg-white p-8 text-center shadow-soft md:p-12">
          <div className="mx-auto grid size-20 place-items-center rounded-full bg-orange/10 text-orange"><ShoppingBag className="size-9" /></div>
          <h2 className="h2 mt-5">Your cart is empty</h2>
          <p className="mt-2 text-charcoal/70">Freshly carved shawarma is just a few taps away.</p>
          <Btn href="/menu" arrow className="mt-7">Explore Menu</Btn>
          <AltOrder className="mt-10" />
        </div>
      </div>
    );
  }

  return (
    <div className="container-x py-10 md:py-16">
      <div className="grid gap-8 lg:grid-cols-[1fr_420px] lg:gap-12">
        {/* Cart summary (first on mobile, right column on desktop) */}
        <aside className="lg:order-2">
          <div className="rounded-[24px] bg-white p-5 shadow-soft md:p-7 lg:sticky lg:top-36">
            <h2 className="text-xl font-semibold">Cart summary</h2>
            <ul className="mt-5 divide-y divide-charcoal/10">
              {cart.lines.map(({ item, qty }) => (
                <li key={item.id} className="flex items-center gap-3 py-4 first:pt-0">
                  <div className="size-16 shrink-0 overflow-hidden rounded-xl"><FoodImage item={item} /></div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{item.name}</p>
                    <p className="text-sm text-charcoal/60">{inr(item.price)} each</p>
                    <div className="mt-2 flex items-center gap-3">
                      <QtyStepper id={item.id} name={item.name} className="h-9" />
                      <button onClick={() => cart.remove(item.id)} className="grid size-9 place-items-center rounded-full text-ui-grey hover:bg-alert/10 hover:text-alert" aria-label={`Remove ${item.name}`}>
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                  <p className="self-start font-bold tabular-nums">{inr(item.price * qty)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-2 space-y-2 border-t border-charcoal/10 pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-charcoal/70">Subtotal ({cart.count} item{cart.count > 1 ? "s" : ""})</dt><dd className="font-semibold tabular-nums">{inr(cart.total)}</dd></div>
              <div className="flex justify-between"><dt className="text-charcoal/70">{mode === "delivery" ? "Delivery" : "Pickup"}</dt><dd className="text-charcoal/70">{mode === "delivery" ? "Confirmed on WhatsApp" : "Free"}</dd></div>
              <div className="flex justify-between border-t border-charcoal/10 pt-3 text-lg"><dt className="font-semibold">Total</dt><dd className="font-bold text-orange tabular-nums">{inr(cart.total)}</dd></div>
            </dl>
          </div>
        </aside>

        {/* Checkout form */}
        <form onSubmit={submit} noValidate className="lg:order-1">
          <h2 className="text-xl font-semibold">How would you like it?</h2>
          <div className="mt-4 grid grid-cols-2 gap-1 rounded-full bg-beige p-1.5" role="radiogroup" aria-label="Order type">
            {([["delivery", "Delivery", Bike], ["pickup", "Pickup", Store]] as const).map(([v, label, Icon]) => (
              <button type="button" key={v} role="radio" aria-checked={mode === v} onClick={() => setMode(v)}
                className={`flex h-12 items-center justify-center gap-2 rounded-full font-semibold transition ${mode === v ? "bg-orange text-white shadow-orange" : "text-charcoal/70 hover:text-orange"}`}>
                <Icon className="size-5" /> {label}
              </button>
            ))}
          </div>
          {mode === "pickup" && <p className="mt-3 text-sm text-charcoal/70">Pick up from <strong>{SITE.outletName}</strong>. We&apos;ll message you when it&apos;s ready.</p>}

          <h2 className="mt-10 text-xl font-semibold">Your details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Name" error={errors.name}>
              <input className="field" autoComplete="name" value={form.name} onChange={set("name")} placeholder="Your name" aria-invalid={!!errors.name} />
            </Field>
            <Field label="Phone" error={errors.phone}>
              <input className="field" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={set("phone")} placeholder="98xxx xxxxx" aria-invalid={!!errors.phone} />
            </Field>
            {mode === "delivery" && (
              <Field label="Delivery address" error={errors.address} className="sm:col-span-2">
                <textarea className="field min-h-24" autoComplete="street-address" value={form.address} onChange={set("address")} placeholder="House name, street, landmark" aria-invalid={!!errors.address} />
              </Field>
            )}
            <Field label="Notes (optional)" className="sm:col-span-2">
              <textarea className="field min-h-20" value={form.notes} onChange={set("notes")} placeholder="Extra sauce? No onions? Tell us." />
            </Field>
          </div>

          <Btn type="submit" size="lg" arrow className="mt-8 w-full sm:w-auto">Place order · {inr(cart.total)}</Btn>
          <p className="mt-3 text-sm text-charcoal/60">Your order is sent to us on WhatsApp for confirmation. Pay on delivery or at pickup.</p>

          <AltOrder className="mt-12" />
        </form>
      </div>
    </div>
  );
}

function Field({ label, error, className = "", children }: { label: string; error?: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      {children}
      {error && <span className="mt-1.5 block text-sm text-alert" role="alert">{error}</span>}
    </label>
  );
}

function AltOrder({ className = "" }: { className?: string }) {
  const { settings: SITE } = useContent();
  return (
    <div className={className}>
      <div className="flex items-center gap-3 text-sm text-ui-grey"><span className="h-px flex-1 bg-charcoal/10" />or order on<span className="h-px flex-1 bg-charcoal/10" /></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <a href={waLink(SITE.whatsapp, `Hi ${SITE.name}! I'd like to place an order.`)} target="_blank" rel="noopener noreferrer"
          className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#25D366] font-semibold text-white transition hover:-translate-y-0.5">
          <WhatsAppIcon /> WhatsApp
        </a>
        <a href={SITE.swiggyUrl} target="_blank" rel="noopener noreferrer"
          className="flex h-12 items-center justify-center rounded-full border-2 border-[#FC8019] font-semibold text-[#FC8019] transition hover:-translate-y-0.5 hover:bg-[#FC8019] hover:text-white">
          Order on Swiggy
        </a>
        <a href={SITE.zomatoUrl} target="_blank" rel="noopener noreferrer"
          className="flex h-12 items-center justify-center rounded-full border-2 border-[#E23744] font-semibold text-[#E23744] transition hover:-translate-y-0.5 hover:bg-[#E23744] hover:text-white">
          Order on Zomato
        </a>
      </div>
    </div>
  );
}
