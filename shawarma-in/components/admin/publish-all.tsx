"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import { publish } from "@/app/admin/actions";

export function PublishAll() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      {msg && <span className="text-sm font-medium">{msg}</span>}
      <button type="button" disabled={pending}
        onClick={() => start(async () => { const r = await publish(); setMsg(r.ok ? r.message ?? "Published" : r.error); router.refresh(); })}
        className="inline-flex h-11 items-center gap-2 rounded-full bg-orange px-5 text-sm font-bold text-white disabled:opacity-50">
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Publish all
      </button>
    </div>
  );
}
