import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { loadOverview } from "@/lib/admin/load";
import { SECTION_LABELS } from "@/lib/admin/util";
import { PublishAll } from "@/components/admin/publish-all";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const { session, sections } = await loadOverview();
  const pending = sections.filter((s) => s.unpublished).map((s) => s.key);
  return (
    <div>
      <h1 className="text-2xl font-extrabold md:text-3xl">Website content</h1>
      <p className="mt-1 text-sm text-muted">Edit a section, save it as a draft, then publish. The live website updates within seconds, no rebuild needed.</p>

      {pending.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-highlight/60 bg-highlight/15 p-4">
          <p className="text-sm font-semibold">{pending.length} section{pending.length > 1 ? "s have" : " has"} unpublished changes.</p>
          {session.role === "admin" ? <PublishAll /> : <p className="text-xs text-muted">An admin needs to publish them.</p>}
        </div>
      )}

      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {sections.map((s) => (
          <li key={s.key}>
            <Link href={`/admin/${s.key}`} className="flex items-center justify-between gap-3 rounded-2xl border border-charcoal/10 bg-white p-4 shadow-sm transition hover:border-orange">
              <span>
                <span className="block font-bold">{SECTION_LABELS[s.key]}</span>
                <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${s.unpublished ? "bg-highlight/25 text-brown" : s.everPublished ? "bg-success/15 text-success" : "bg-beige text-muted"}`}>
                  {s.unpublished ? "Draft not published" : s.everPublished ? "Live" : "Built-in content"}
                </span>
                {s.publishedAt && <span className="mt-1 block text-xs text-muted">Published {new Date(s.publishedAt).toLocaleString("en-IN")}</span>}
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
