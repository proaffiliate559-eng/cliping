import { randomUUID } from "node:crypto";
import sharp, { type OutputInfo } from "sharp";
import { NextResponse, type NextRequest } from "next/server";
import { AuthError, requireRole } from "@/lib/admin/auth";
import { MEDIA_FOLDERS, type MediaFolder } from "@/lib/admin/util";
import { MEDIA_BUCKET } from "@/lib/supabase/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 10 * 1024 * 1024; // incoming file; the optimised WebP is far smaller
/** Longest side after optimisation, and the smallest acceptable source size, per folder. */
const PRESETS: Record<MediaFolder, { max: number; min: number }> = {
  banners: { max: 1920, min: 600 },
  menu: { max: 1200, min: 300 },
  gallery: { max: 1600, min: 400 },
  branding: { max: 800, min: 64 },
  misc: { max: 1600, min: 64 },
};

/** Identify the real format from the file's first bytes (never trust the extension or browser MIME). */
function sniff(b: Buffer): "jpeg" | "png" | "webp" | "avif" | null {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "webp";
  if (b.toString("ascii", 4, 8) === "ftyp" && /^avi[fs]$/.test(b.toString("ascii", 8, 12))) return "avif";
  return null;
}

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: NextRequest) {
  // Same-origin only (blocks cross-site form posts riding on the session cookie).
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== req.headers.get("host")) return bad("Cross-origin upload refused", 403);

  let session;
  try {
    session = await requireRole("editor");
  } catch (err) {
    return bad(err instanceof AuthError ? err.message : "Not allowed", 403);
  }

  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BYTES + 64 * 1024) return bad("Image is too large (max 10 MB).", 413);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return bad("Could not read the upload.");
  }
  const file = form.get("file");
  const folder = String(form.get("folder") ?? "misc") as MediaFolder;
  if (!(file instanceof File)) return bad("No file received.");
  if (!MEDIA_FOLDERS.includes(folder)) return bad("Invalid folder.");
  if (file.size === 0) return bad("The file is empty.");
  if (file.size > MAX_BYTES) return bad("Image is too large (max 10 MB).", 413);

  const input = Buffer.from(await file.arrayBuffer());
  const format = sniff(input);
  if (!format) return bad("Only JPG, PNG, WebP or AVIF images are allowed.", 415);

  const preset = PRESETS[folder];
  let out: { data: Buffer; info: OutputInfo };
  try {
    const img = sharp(input, { limitInputPixels: 60_000_000, failOn: "error" });
    const meta = await img.metadata();
    if (!meta.width || !meta.height) return bad("This image could not be read.");
    if ((meta.pages ?? 1) > 1) return bad("Animated images are not supported.");
    if (Math.min(meta.width, meta.height) < preset.min) {
      return bad(`Image is too small (${meta.width}×${meta.height}). Use at least ${preset.min}px on the short side.`);
    }
    out = await img
      .rotate() // respect phone EXIF orientation
      .resize({ width: preset.max, height: preset.max, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82, alphaQuality: 90, effort: 4 })
      .toBuffer({ resolveWithObject: true }); // metadata (EXIF/GPS) is stripped by default
  } catch {
    return bad("This file is not a valid image.", 415);
  }

  const base = file.name.replace(/\.[^.]*$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "image";
  const path = `${folder}/${Date.now().toString(36)}-${randomUUID().slice(0, 8)}-${base}.webp`;

  const bucket = session.supabase.storage.from(MEDIA_BUCKET);
  const { error } = await bucket.upload(path, out.data, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
  if (error) return bad(`Upload failed: ${error.message}`, 500);

  return NextResponse.json({
    url: bucket.getPublicUrl(path).data.publicUrl,
    path,
    width: out.info.width,
    height: out.info.height,
    bytes: out.info.size,
    originalBytes: file.size,
  });
}
