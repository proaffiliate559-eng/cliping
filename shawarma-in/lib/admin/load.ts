import "server-only";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin/auth";
import { sameJson } from "@/lib/admin/util";
import { normalizeDoc } from "@/lib/content/normalize";
import { CONTENT_KEYS, type ContentKey, type SiteContent } from "@/lib/content/schema";
import type { SectionMeta } from "@/components/admin/section-editor";

type Row = { key: string; draft: unknown; published: unknown; draft_updated_at: string | null; published_at: string | null };

/** Signed-in team member or redirect. The (panel) layout already blocks others; this keeps pages safe on their own. */
export async function requirePanel() {
  const s = await getAdminSession();
  if (!s || !s.role) redirect("/admin/login");
  return s as NonNullable<typeof s> & { role: NonNullable<typeof s.role> };
}

async function rows(keys: ContentKey[]) {
  const s = await requirePanel();
  const { data, error } = await s.supabase
    .from("site_content")
    .select("key, draft, published, draft_updated_at, published_at")
    .in("key", keys);
  if (error) throw error;
  return { s, rows: (data ?? []) as Row[] };
}

function toSection<K extends ContentKey>(key: K, row: Row | undefined): { doc: SiteContent[K]; meta: SectionMeta } {
  const doc = normalizeDoc(key, row?.draft ?? row?.published);
  const live = row?.published ? normalizeDoc(key, row.published) : null;
  return {
    doc,
    meta: {
      updatedAt: row?.draft_updated_at ?? null,
      publishedAt: row?.published_at ?? null,
      everPublished: !!row?.published,
      unpublished: !!row?.draft && (!live || !sameJson(doc, live)),
    },
  };
}

/** Load one section for its editor: the draft if there is one, else what is live, else defaults. */
export async function loadSection<K extends ContentKey>(key: K, extra: ContentKey[] = []) {
  const { s, rows: r } = await rows([key, ...extra]);
  const get = <J extends ContentKey>(k: J) => toSection(k, r.find((x) => x.key === k));
  return { session: s, ...get(key), get };
}

export async function loadOverview() {
  const { s, rows: r } = await rows(CONTENT_KEYS);
  return { session: s, sections: CONTENT_KEYS.map((k) => ({ key: k, ...toSection(k, r.find((x) => x.key === k)).meta })) };
}
