"use client";

import type { MediaFolder } from "@/lib/admin/util";

export const ACCEPT = "image/jpeg,image/png,image/webp,image/avif";
const MIN_SIDE: Record<MediaFolder, number> = { banners: 600, menu: 300, gallery: 400, branding: 64, misc: 64 };

export type UploadResult = { url: string; path: string; width: number; height: number; bytes: number; originalBytes: number };

/** Quick checks in the browser (the server repeats them and decides). */
export async function precheck(file: File, folder: MediaFolder): Promise<string | null> {
  if (!ACCEPT.split(",").includes(file.type)) return "Use a JPG, PNG, WebP or AVIF image.";
  if (file.size > 10 * 1024 * 1024) return "Image is too large (max 10 MB).";
  const dims = await new Promise<{ w: number; h: number } | null>((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { resolve({ w: img.naturalWidth, h: img.naturalHeight }); URL.revokeObjectURL(url); };
    img.onerror = () => { resolve(null); URL.revokeObjectURL(url); };
    img.src = url;
  });
  if (!dims) return "This file could not be read as an image.";
  if (Math.min(dims.w, dims.h) < MIN_SIDE[folder]) return `Image is too small (${dims.w}×${dims.h}). Use at least ${MIN_SIDE[folder]}px on the short side.`;
  return null;
}

/** Upload with progress. The server validates, resizes and converts to WebP. */
export function uploadImage(file: File, folder: MediaFolder, onProgress?: (pct: number) => void): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const body = new FormData();
    body.append("file", file);
    body.append("folder", folder);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/upload");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      let json: { error?: string } & Partial<UploadResult> = {};
      try { json = JSON.parse(xhr.responseText); } catch {}
      if (xhr.status >= 200 && xhr.status < 300 && json.url) resolve(json as UploadResult);
      else reject(new Error(json.error || `Upload failed (${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error("Network error during upload."));
    xhr.send(body);
  });
}

export const kb = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
