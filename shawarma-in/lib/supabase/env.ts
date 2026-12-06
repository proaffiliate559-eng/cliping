// Public Supabase settings. NEXT_PUBLIC_* values are baked in at build time,
// so set them before running `npm run build` (locally, on Vercel or on Hostinger).
export const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const cmsConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const MEDIA_BUCKET = "site-media";
