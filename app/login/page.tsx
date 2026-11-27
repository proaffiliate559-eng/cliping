"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Megaphone, Scissors } from "lucide-react";
import { useStoreMaybe } from "@/lib/store";
import { Button, cn, Field, inputCls } from "@/components/ui";

function LoginInner() {
  const params = useSearchParams();
  const router = useRouter();
  const s = useStoreMaybe();
  const [role, setRole] = useState<"clipper" | "brand">(params.get("role") === "brand" ? "brand" : "clipper");
  const [step, setStep] = useState<"id" | "otp">("id");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");

  const go = () => {
    s?.setRole(role);
    router.push(role === "brand" ? "/brand" : "/clipper");
  };

  return (
    <div className="mx-auto grid min-h-[calc(100dvh-4rem)] max-w-md place-items-center px-4 py-10">
      <div className="w-full">
        <h1 className="font-display text-3xl font-bold">{step === "id" ? "Shuru karte hain" : "OTP daalo"}</h1>
        <p className="mt-1 text-muted">{step === "id" ? "Phone ya email se login — password ki zaroorat nahi." : `${phone || "aapke number"} pe 6-digit code bheja hai.`}</p>

        {step === "id" ? (
          <>
            <div className="mt-8 grid grid-cols-2 gap-3">
              {([
                ["clipper", "Main clipper hoon", "Clips banake kamaana hai", Scissors],
                ["brand", "Creator / Brand", "Clips banwane hain", Megaphone],
              ] as const).map(([r, t, d, I]) => (
                <button
                  key={r}
                  onClick={() => setRole(r)}
                  className={cn(
                    "rounded-2xl border p-4 text-left transition",
                    role === r ? (r === "brand" ? "border-brand bg-brand/10" : "border-accent bg-accent/10") : "border-line bg-surface hover:border-line-2",
                  )}
                  aria-pressed={role === r}
                >
                  <I className={cn("size-5", r === "brand" ? "text-brand" : "text-accent")} />
                  <div className="mt-3 font-semibold">{t}</div>
                  <div className="text-xs text-muted">{d}</div>
                </button>
              ))}
            </div>
            <div className="mt-6 space-y-4">
              <Field label="Mobile number ya email">
                <input className={inputCls} placeholder="+91 98765 43210" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" />
              </Field>
              <Button variant={role === "brand" ? "brand" : "primary"} sz="lg" className="w-full" onClick={() => setStep("otp")}>
                OTP bhejo
              </Button>
              <p className="text-center text-xs text-dim">Continue karke aap Terms, Privacy (DPDP) aur Content policy se agree karte ho.</p>
            </div>
          </>
        ) : (
          <div className="mt-8 space-y-4">
            <Field label="6-digit OTP" hint="Demo: koi bhi 6 digit daalo">
              <input className={cn(inputCls, "tnum text-center text-xl tracking-[0.5em]")} maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} inputMode="numeric" autoComplete="one-time-code" autoFocus />
            </Field>
            <Button variant={role === "brand" ? "brand" : "primary"} sz="lg" className="w-full" disabled={otp.length !== 6} onClick={go}>
              Verify & continue
            </Button>
            <button className="flex items-center gap-1 text-sm text-muted hover:text-fg" onClick={() => setStep("id")}>
              <ArrowLeft className="size-4" /> Number badlo
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Login() {
  return (
    <Suspense>
      <LoginInner />
    </Suspense>
  );
}
