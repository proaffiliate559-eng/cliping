"use client";

import { useEffect, useRef, useState } from "react";
import { ImageIcon, Images, Loader2, Upload, X } from "lucide-react";
import type { MediaFolder } from "@/lib/admin/util";
import { listMedia, type MediaFile } from "@/app/admin/actions";
import { ACCEPT, kb, precheck, uploadImage } from "./upload";

/** Image field: upload / replace (validated + optimised on the server), pick from the library, or clear. */
export function ImagePicker({ label, value, onChange, folder, hint, error, aspect = "aspect-[4/3]", allowEmpty = true, dark = false }: {
  label: string; value: string; onChange: (url: string) => void; folder: MediaFolder;
  hint?: string; error?: string; aspect?: string; allowEmpty?: boolean; dark?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [library, setLibrary] = useState(false);

  const pick = async (file?: File) => {
    if (!file) return;
    setMsg(null);
    const problem = await precheck(file, folder);
    if (problem) return setMsg({ ok: false, text: problem });
    setBusy(0);
    try {
      const r = await uploadImage(file, folder, setBusy);
      onChange(r.url);
      setMsg({ ok: true, text: `Uploaded & optimised: ${kb(r.originalBytes)} → ${kb(r.bytes)} (${r.width}×${r.height} WebP). Save to keep it.` });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div>
      <p className="mb-1 text-sm font-semibold">{label}</p>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className={`relative w-full shrink-0 overflow-hidden rounded-xl border border-charcoal/10 ${dark ? "bg-charcoal" : "bg-[repeating-conic-gradient(#f3ede4_0_25%,#fff_0_50%)] bg-[length:16px_16px]"} sm:w-44 ${aspect}`}>
          {value ? <img src={value} alt="" className="h-full w-full object-contain" /> : (
            <div className="grid h-full place-items-center text-charcoal/30"><ImageIcon className="size-8" /></div>
          )}
          {busy !== null && (
            <div className="absolute inset-0 grid place-items-center bg-white/80 text-sm font-semibold">
              <span className="flex items-center gap-2"><Loader2 className="size-4 animate-spin" /> {busy < 100 ? `${busy}%` : "Optimising…"}</span>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={input} type="file" accept={ACCEPT} className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
          <button type="button" disabled={busy !== null} onClick={() => input.current?.click()}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-orange px-4 text-sm font-bold text-white disabled:opacity-50">
            <Upload className="size-4" /> {value ? "Replace" : "Upload"}
          </button>
          <button type="button" disabled={busy !== null} onClick={() => setLibrary(true)}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-charcoal/20 px-4 text-sm font-semibold">
            <Images className="size-4" /> Library
          </button>
          {value && allowEmpty && (
            <button type="button" disabled={busy !== null} onClick={() => onChange("")}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-charcoal/20 px-4 text-sm font-semibold text-alert">
              <X className="size-4" /> Remove
            </button>
          )}
        </div>
      </div>
      {msg ? <p className={`mt-1.5 text-sm ${msg.ok ? "text-success" : "text-alert"}`} role="status">{msg.text}</p>
        : error ? <p className="mt-1.5 text-sm text-alert">{error}</p>
        : <p className="mt-1.5 text-xs text-muted">{hint ?? "JPG, PNG, WebP or AVIF up to 10 MB. Converted to WebP automatically."}</p>}
      {library && <LibraryModal onClose={() => setLibrary(false)} onPick={(url) => { onChange(url); setLibrary(false); }} />}
    </div>
  );
}

function LibraryModal({ onClose, onPick }: { onClose: () => void; onPick: (url: string) => void }) {
  const [files, setFiles] = useState<MediaFile[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    listMedia().then((r) => (r.ok ? setFiles(r.data ?? []) : setErr(r.error)));
  }, []);
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-charcoal/50 sm:items-center" role="dialog" aria-modal="true" aria-label="Choose an image" onClick={onClose}>
      <div className="max-h-[85dvh] w-full overflow-hidden rounded-t-3xl bg-white sm:max-w-3xl sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-charcoal/10 p-4">
          <h3 className="font-bold">Media library</h3>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-9 place-items-center rounded-full hover:bg-beige"><X className="size-5" /></button>
        </div>
        <div className="max-h-[70dvh] overflow-y-auto p-4">
          {err && <p className="text-sm text-alert">{err}</p>}
          {!files && !err && <p className="flex items-center gap-2 text-sm text-muted"><Loader2 className="size-4 animate-spin" /> Loading…</p>}
          {files?.length === 0 && <p className="text-sm text-muted">No uploads yet. Use “Upload” instead.</p>}
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
            {files?.map((f) => (
              <button type="button" key={f.path} onClick={() => onPick(f.url)} className="group overflow-hidden rounded-xl border border-charcoal/10 text-left hover:border-orange">
                <img src={f.url} alt="" loading="lazy" className="aspect-square w-full bg-beige object-cover" />
                <span className="block truncate px-2 py-1 text-[11px] text-muted">{f.path.split("/")[0]} · {kb(f.size)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
