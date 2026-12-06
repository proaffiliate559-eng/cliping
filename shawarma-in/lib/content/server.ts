import "server-only";
import { cache } from "react";
import { DEFAULT_CONTENT } from "./defaults";
import { normalizeAll } from "./normalize";
import type { SiteContent } from "./schema";
import { SUPABASE_ANON_KEY, SUPABASE_URL, cmsConfigured } from "../supabase/env";

/** Cache tag for published content. Publishing calls revalidateTag(CONTENT_TAG): no rebuild needed. */
export const CONTENT_TAG = "site-content";

/**
 * Published content for the public website. Read with the anon key (only the `published`
 * column is readable), cached by Next and refreshed instantly when an admin publishes.
 */
export const getContent = cache(async (): Promise<SiteContent> => {
  if (!cmsConfigured) return DEFAULT_CONTENT;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/site_content?select=key,published`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      next: { tags: [CONTENT_TAG], revalidate: 600 },
    });
    if (!res.ok) throw new Error(`Supabase responded ${res.status}`);
    const rows = (await res.json()) as { key: string; published: unknown }[];
    return normalizeAll(rows.map((r) => ({ key: r.key, value: r.published })));
  } catch (err) {
    // At build time fall back to the built-in content; at runtime rethrow so Next keeps
    // serving the last good page instead of replacing it with defaults.
    if (process.env.NEXT_PHASE === "phase-production-build") {
      console.warn("[cms] could not load content during build, using defaults:", err);
      return DEFAULT_CONTENT;
    }
    throw err;
  }
});
