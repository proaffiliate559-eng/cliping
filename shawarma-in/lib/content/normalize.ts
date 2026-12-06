import { DEFAULT_CONTENT } from "./defaults";
import { CONTENT_KEYS, SCHEMAS, type ContentKey, type SiteContent } from "./schema";

/** Merge a stored document over the defaults and validate it. Invalid data never reaches the page. */
export function normalizeDoc<K extends ContentKey>(key: K, raw: unknown): SiteContent[K] {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return DEFAULT_CONTENT[key];
  const parsed = SCHEMAS[key].safeParse({ ...DEFAULT_CONTENT[key], ...(raw as object) });
  if (parsed.success) return parsed.data as SiteContent[K];
  console.warn(`[cms] "${key}" failed validation, using defaults:`, parsed.error.issues.slice(0, 3));
  return DEFAULT_CONTENT[key];
}

export function normalizeAll(rows: { key: string; value: unknown }[]): SiteContent {
  const byKey = new Map(rows.map((r) => [r.key, r.value]));
  return Object.fromEntries(CONTENT_KEYS.map((k) => [k, normalizeDoc(k, byKey.get(k))])) as SiteContent;
}
