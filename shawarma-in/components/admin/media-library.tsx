"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Copy, Loader2, Trash2, Upload } from "lucide-react";
import { deleteMedia, type MediaFile } from "@/app/admin/actions";
import { MEDIA_FOLDERS, type MediaFolder } from "@/lib/admin/util";
import type { Role } from "@/lib/admin/auth";
import { ACCEPT, kb, precheck, uploadImage } from "./upload";
import { inputCls } from "./fields";

export function MediaLibrary({ files, role }: { files: MediaFile[]; role: Role }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [folder, setFolder] = useState<MediaFolder>("misc");
  const [filter, setFilter] = useState<"all" | MediaFolder>("all");
  const [progress, setProgress] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const onFiles = async (list: FileList | null) => {
    if (!list?.length) return;
    setMsg(null);
    let done = 0;
    for (const file of Array.from(list)) {
      const pre = await precheck(file, folder);
      if (pre) { setMsg({ ok: false, text: `${file.name}: ${pre}` }); continue; }
      try {
        setProgress(0);
        const r = await uploadImage(file, folder, setProgress);
        done++;
        setMsg({ ok: true, text: `Uploaded ${done} image${done > 1 ? "s" : ""} (${kb(r.originalBytes)} → ${kb(r.bytes)} WebP)` });
      } catch (e) {
        setMsg({ ok: false, text: `${file.name}: ${(e as Error).message}` });
      }
    }
    setProgress(null);
    if (input.current) input.current.value = "";
    router.refresh();
  };

  const remove = (f: MediaFile) => {
    if (!confirm("Delete this image permanently?")) return;
    start(async () => {
      const r = await deleteMedia(f.path);
      setMsg(r.ok ? { ok: true, text: "Image deleted." } : { ok: false, text: r.error });
      router.refresh();
    });
  };

  const shown = files.filter((f) => filter === "all" || f.path.startsWith(`${filter}/`));

  return (
    <div className="grid gap-5">
      <section className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-sm md:p-6">
        <h2 className="text-lg font-bold">Upload images</h2>
        <p className="mt-0.5 text-sm text-muted">JPG, PNG, WebP or AVIF up to 10 MB. Images are resized, stripped of location data and converted to WebP automatically.</p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <select aria-label="Folder" className={`${inputCls} sm:w-48`} value={folder} onChange={(e) => setFolder(e.target.value as MediaFolder)}>
            {MEDIA_FOLDERS.map((f) => <option key={f} value={f}>{f[0].toUpperCase() + f.slice(1)}</option>)}
          </select>
          <button type="button" disabled={progress !== null} onClick={() => input.current?.click()}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-orange px-5 font-bold text-white disabled:opacity-60">
            {progress !== null ? <><Loader2 className="size-5 animate-spin" /> {progress < 100 ? `${progress}%` : "Optimising…"}</> : <><Upload className="size-5" /> Choose images</>}
          </button>
          <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={(e) => onFiles(e.target.files)} />
        </div>
        {msg && <p className={`mt-3 text-sm ${msg.ok ? "text-success" : "text-alert"}`} role="status">{msg.text}</p>}
      </section>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
        {(["all", ...MEDIA_FOLDERS] as const).map((f) => (
          <button key={f} type="button" onClick={() => setFilter(f)}
            className={`shrink-0 rounded-full px-3.5 py-2 text-sm font-semibold capitalize ${filter === f ? "bg-charcoal text-white" : "bg-white"}`}>{f}</button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="rounded-2xl bg-white p-8 text-center text-sm text-muted">No uploaded images yet. Built-in website images are not listed here.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((f) => (
            <li key={f.path} className="overflow-hidden rounded-xl border border-charcoal/10 bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.url} alt="" loading="lazy" className="aspect-square w-full bg-beige object-cover" />
              <div className="p-2.5">
                <p className="truncate text-xs text-muted" title={f.path}>{f.path.split("/")[0]} · {kb(f.size)}</p>
                <p className={`mt-1 truncate text-xs font-semibold ${f.usedIn.length ? "text-success" : "text-muted"}`}>{f.usedIn.length ? `Used: ${f.usedIn.join(", ")}` : "Not used"}</p>
                <div className="mt-2 flex gap-1.5">
                  <button type="button" onClick={() => navigator.clipboard?.writeText(f.url).then(() => setMsg({ ok: true, text: "Link copied." }))}
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg border border-charcoal/10 text-xs font-semibold"><Copy className="size-3.5" />Link</button>
                  {role === "admin" && (
                    <button type="button" disabled={pending || f.usedIn.length > 0} onClick={() => remove(f)} aria-label="Delete image"
                      title={f.usedIn.length ? "In use: replace it first" : "Delete"}
                      className="grid size-9 place-items-center rounded-lg border border-alert/30 text-alert disabled:opacity-30"><Trash2 className="size-4" /></button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
