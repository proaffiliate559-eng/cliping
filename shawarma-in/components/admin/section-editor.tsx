"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, CircleAlert, Loader2, RotateCcw, Save, Send } from "lucide-react";
import { discardDraft, publish, saveDraft } from "@/app/admin/actions";
import { sameJson } from "@/lib/admin/util";
import type { Role } from "@/lib/admin/auth";
import type { ContentKey } from "@/lib/content/schema";

export type SectionMeta = { updatedAt: string | null; publishedAt: string | null; unpublished: boolean; everPublished: boolean };

/** Shared save / publish / discard logic and the sticky action bar for every CMS section. */
export function SectionEditor<T extends object>({ sectionKey, title, description, initial, meta, role, children }: {
  sectionKey: ContentKey;
  title: string;
  description: string;
  initial: T;
  meta: SectionMeta;
  role: Role;
  children: (doc: T, set: (patch: Partial<T>) => void, err: (path: string) => string | undefined) => React.ReactNode;
}) {
  const router = useRouter();
  const [doc, setDoc] = useState<T>(initial);
  const [saved, setSaved] = useState<T>(initial);
  const [base, setBase] = useState(meta.updatedAt);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const dirty = useMemo(() => !sameJson(doc, saved), [doc, saved]);
  const needsPublish = meta.unpublished || dirty;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const set = (patch: Partial<T>) => setDoc((d) => ({ ...d, ...patch }));
  const err = (path: string) => errors[path];

  const doSave = async () => {
    const r = await saveDraft(sectionKey, doc, base);
    if (!r.ok) {
      setErrors(r.fieldErrors ?? {});
      setToast({ ok: false, text: r.error });
      return false;
    }
    setErrors({});
    setSaved(doc);
    setBase(r.data?.updatedAt ?? base);
    return true;
  };

  const onSave = () => start(async () => {
    if (await doSave()) {
      setToast({ ok: true, text: role === "admin" ? "Draft saved. Publish to make it live." : "Draft saved. An admin can now publish it." });
      router.refresh();
    }
  });

  const onPublish = () => start(async () => {
    if (dirty && !(await doSave())) return;
    const r = await publish([sectionKey]);
    setToast(r.ok ? { ok: true, text: `${r.message}. The website is updated.` } : { ok: false, text: r.error });
    router.refresh();
  });

  const onDiscard = () => {
    if (!confirm("Discard all unpublished changes in this section?")) return;
    start(async () => {
      const r = await discardDraft(sectionKey);
      setToast(r.ok ? { ok: true, text: "Changes discarded." } : { ok: false, text: r.error });
      if (r.ok) window.location.reload();
    });
  };

  const errorCount = Object.keys(errors).length;

  return (
    <div className="pb-28">
      <header className="mb-5">
        <h1 className="text-2xl font-extrabold md:text-3xl">{title}</h1>
        <p className="mt-1 text-sm text-muted">{description}</p>
        <p className="mt-2 inline-flex flex-wrap items-center gap-2 text-xs font-semibold">
          {needsPublish
            ? <span className="rounded-full bg-highlight/25 px-2.5 py-1 text-brown">{dirty ? "Unsaved changes" : "Saved draft, not live yet"}</span>
            : <span className="rounded-full bg-success/15 px-2.5 py-1 text-success">Live on website</span>}
          {meta.publishedAt && <span className="text-muted">Last published {new Date(meta.publishedAt).toLocaleString("en-IN")}</span>}
          {!meta.everPublished && <span className="text-muted">Website currently shows the built-in content</span>}
        </p>
      </header>

      {errorCount > 0 && (
        <div className="mb-4 rounded-xl border border-alert/30 bg-alert/5 p-3 text-sm text-alert" role="alert">
          {errorCount} field{errorCount > 1 ? "s need" : " needs"} fixing:
          <ul className="mt-1 list-disc pl-5">{Object.entries(errors).slice(0, 6).map(([k, v]) => <li key={k}><code>{k || "section"}</code>: {v}</li>)}</ul>
        </div>
      )}

      <div className="grid gap-5">{children(doc, set, err)}</div>

      {/* Sticky action bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-charcoal/10 bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur md:left-64">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-2">
          {toast && (
            <p className={`flex w-full items-center gap-1.5 text-sm font-medium md:w-auto md:flex-1 ${toast.ok ? "text-success" : "text-alert"}`} role="status">
              {toast.ok ? <CheckCircle2 className="size-4 shrink-0" /> : <CircleAlert className="size-4 shrink-0" />}{toast.text}
            </p>
          )}
          <div className="ml-auto flex w-full gap-2 md:w-auto">
            {meta.everPublished && meta.unpublished && !dirty && (
              <button type="button" onClick={onDiscard} disabled={pending} title="Discard unpublished changes"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-charcoal/20 px-4 text-sm font-semibold disabled:opacity-50">
                <RotateCcw className="size-4" /><span className="max-sm:sr-only">Discard</span>
              </button>
            )}
            <button type="button" onClick={onSave} disabled={pending || !dirty}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full border-[1.5px] border-charcoal px-5 text-sm font-bold disabled:opacity-40 md:flex-none">
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save draft
            </button>
            {role === "admin" && (
              <button type="button" onClick={onPublish} disabled={pending || !needsPublish}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-orange px-5 text-sm font-bold text-white disabled:opacity-40 md:flex-none">
                {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} {dirty ? "Save & publish" : "Publish"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
