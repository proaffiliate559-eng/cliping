"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { AuthError, requireRole, type Role } from "@/lib/admin/auth";
import { MEDIA_FOLDERS, SECTION_LABELS } from "@/lib/admin/util";
import { CONTENT_TAG } from "@/lib/content/server";
import { CONTENT_KEYS, SCHEMAS, type ContentKey } from "@/lib/content/schema";
import { MEDIA_BUCKET } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";

export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

const isKey = (k: unknown): k is ContentKey => typeof k === "string" && (CONTENT_KEYS as string[]).includes(k);

function fail(err: unknown): { ok: false; error: string } {
  if (err instanceof AuthError) return { ok: false, error: err.message };
  const msg = (err as { message?: string })?.message;
  console.error("[admin]", err);
  return { ok: false, error: msg && msg.length < 200 ? msg : "Something went wrong. Please try again." };
}

/** Save a section as a draft. The live site is unchanged until it is published. */
export async function saveDraft(key: ContentKey, data: unknown, baseUpdatedAt: string | null): Promise<ActionResult<{ updatedAt: string }>> {
  try {
    if (!isKey(key)) return { ok: false, error: "Unknown section." };
    const { supabase } = await requireRole("editor");

    const parsed = SCHEMAS[key].safeParse(data);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const i of parsed.error.issues) fieldErrors[i.path.join(".")] ??= i.message;
      return { ok: false, error: "Please fix the highlighted fields.", fieldErrors };
    }

    const { data: row, error: readErr } = await supabase.from("site_content").select("draft_updated_at").eq("key", key).maybeSingle();
    if (readErr) throw readErr;
    if (row && baseUpdatedAt && new Date(row.draft_updated_at).getTime() !== new Date(baseUpdatedAt).getTime()) {
      return { ok: false, error: "Someone else saved this section after you opened it. Copy your changes, reload the page and try again." };
    }

    const q = row
      ? supabase.from("site_content").update({ draft: parsed.data }).eq("key", key).select("draft_updated_at").single()
      : supabase.from("site_content").insert({ key, draft: parsed.data }).select("draft_updated_at").single();
    const { data: saved, error } = await q;
    if (error) throw error;
    revalidatePath("/admin", "layout");
    return { ok: true, data: { updatedAt: saved.draft_updated_at }, message: "Draft saved" };
  } catch (err) {
    return fail(err);
  }
}

/** Publish drafts to the live site (admins only). Pages refresh on the next visit, no rebuild. */
export async function publish(keys?: ContentKey[]): Promise<ActionResult<{ published: string[] }>> {
  try {
    if (keys && !keys.every(isKey)) return { ok: false, error: "Unknown section." };
    const { supabase } = await requireRole("admin");
    const { data, error } = await supabase.rpc("publish_site_content", { p_keys: keys ?? null });
    if (error) throw error;
    const published = (data as string[] | null) ?? [];
    revalidateTag(CONTENT_TAG);
    revalidatePath("/", "layout");
    const names = published.map((k) => SECTION_LABELS[k as ContentKey] ?? k);
    return { ok: true, data: { published }, message: names.length ? `Live now: ${names.join(", ")}` : "Nothing new to publish" };
  } catch (err) {
    return fail(err);
  }
}

/** Throw away unpublished edits for a section (back to what is live). */
export async function discardDraft(key: ContentKey): Promise<ActionResult> {
  try {
    if (!isKey(key)) return { ok: false, error: "Unknown section." };
    const { supabase } = await requireRole("editor");
    const { data: row, error } = await supabase.from("site_content").select("published").eq("key", key).maybeSingle();
    if (error) throw error;
    if (!row?.published) return { ok: false, error: "This section has never been published, so there is nothing to go back to." };
    const { error: upErr } = await supabase.from("site_content").update({ draft: row.published }).eq("key", key);
    if (upErr) throw upErr;
    revalidatePath("/admin", "layout");
    return { ok: true, message: "Changes discarded" };
  } catch (err) {
    return fail(err);
  }
}

export async function signOut() {
  const supabase = await createSupabaseServer();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

/* ───────────── Media ───────────── */

export type MediaFile = { path: string; url: string; size: number; createdAt: string; usedIn: string[] };

async function mediaUsage(supabase: Awaited<ReturnType<typeof createSupabaseServer>>) {
  const { data, error } = await supabase.from("site_content").select("key, draft, published");
  if (error) throw error;
  return (data ?? []).map((r) => ({ key: r.key as ContentKey, text: JSON.stringify(r.draft) + JSON.stringify(r.published) }));
}

export async function listMedia(): Promise<ActionResult<MediaFile[]>> {
  try {
    const { supabase } = await requireRole("editor");
    const usage = await mediaUsage(supabase);
    const bucket = supabase.storage.from(MEDIA_BUCKET);
    const files: MediaFile[] = [];
    for (const folder of MEDIA_FOLDERS) {
      const { data, error } = await bucket.list(folder, { limit: 500, sortBy: { column: "created_at", order: "desc" } });
      if (error) throw error;
      for (const f of data ?? []) {
        if (!f.id) continue; // sub-folder placeholder
        const path = `${folder}/${f.name}`;
        const url = bucket.getPublicUrl(path).data.publicUrl;
        files.push({
          path,
          url,
          size: Number((f.metadata as { size?: number } | null)?.size ?? 0),
          createdAt: f.created_at ?? "",
          usedIn: usage.filter((u) => u.text.includes(path)).map((u) => SECTION_LABELS[u.key] ?? u.key),
        });
      }
    }
    files.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { ok: true, data: files };
  } catch (err) {
    return fail(err);
  }
}

/** Delete an uploaded image (admins only). Refuses while any draft or live section still uses it. */
export async function deleteMedia(path: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireRole("admin");
    if (!/^[a-z]+\/[\w.-]+$/.test(path) || !MEDIA_FOLDERS.some((f) => path.startsWith(`${f}/`))) {
      return { ok: false, error: "Invalid file." };
    }
    const used = (await mediaUsage(supabase)).filter((u) => u.text.includes(path));
    if (used.length) {
      return { ok: false, error: `Still used in: ${used.map((u) => SECTION_LABELS[u.key]).join(", ")}. Replace it there (and publish) first.` };
    }
    const { error } = await supabase.storage.from(MEDIA_BUCKET).remove([path]);
    if (error) throw error;
    revalidatePath("/admin/media");
    return { ok: true, message: "Image deleted" };
  } catch (err) {
    return fail(err);
  }
}

/* ───────────── Team ───────────── */

export type Member = { user_id: string; email: string; role: Role; created_at: string };

export async function listMembers(): Promise<ActionResult<Member[]>> {
  try {
    const { supabase } = await requireRole("admin");
    const { data, error } = await supabase.rpc("cms_list_members");
    if (error) throw error;
    return { ok: true, data: (data ?? []) as Member[] };
  } catch (err) {
    return fail(err);
  }
}

const isRole = (r: unknown): r is Role => r === "admin" || r === "editor";

export async function addMember(email: string, role: Role): Promise<ActionResult> {
  try {
    if (!isRole(role) || !/^\S+@\S+\.\S+$/.test(email)) return { ok: false, error: "Enter a valid email and role." };
    const { supabase } = await requireRole("admin");
    const { error } = await supabase.rpc("cms_add_member", { p_email: email.trim(), p_role: role });
    if (error) throw error;
    revalidatePath("/admin/team");
    return { ok: true, message: `${email} can now sign in as ${role}` };
  } catch (err) {
    return fail(err);
  }
}

export async function setMemberRole(userId: string, role: Role): Promise<ActionResult> {
  try {
    if (!isRole(role)) return { ok: false, error: "Invalid role." };
    const { supabase } = await requireRole("admin");
    const { error } = await supabase.from("admin_users").update({ role }).eq("user_id", userId);
    if (error) throw error;
    revalidatePath("/admin", "layout");
    return { ok: true, message: "Role updated" };
  } catch (err) {
    return fail(err);
  }
}

export async function removeMember(userId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireRole("admin");
    const { error } = await supabase.from("admin_users").delete().eq("user_id", userId);
    if (error) throw error;
    revalidatePath("/admin/team");
    return { ok: true, message: "Access removed" };
  } catch (err) {
    return fail(err);
  }
}
