import { supabase, supabaseConfigured } from "./supabase";
import { detectKind, formatBytes, MEDIA_LABELS } from "./media";
import type { MediaKind } from "../types";

/* ============================================================
   MEDIA UPLOADS
   Files go to the shop's storage bucket and what is kept is a
   URL.

   They used to be turned into base64 data URLs and carried
   inside the row that referenced them. A few megabytes of that
   filled the browser's storage, and once it was full the owner's
   uploads stopped saving — which is the failure this replaces.
   It also meant every visitor downloaded every asset inline with
   the page, uncacheable, before anything could render.

   Writing here needs an owner session; the bucket's policies say
   so, and they consult the same `is_admin()` as the rest.
   ============================================================ */

export const MEDIA_BUCKET = "media";

/**
 * Ceilings, now that files are not squeezed into browser storage.
 *
 * These are about what a visitor will tolerate downloading, not about what
 * fits any more — a hero video that takes ten seconds to appear has already
 * lost the customer, however comfortably it uploads.
 */
export const UPLOAD_LIMITS: Record<MediaKind, number> = {
  image: 10_000_000,
  video: 40_000_000,
  animation: 15_000_000,
  model3d: 25_000_000,
};

/** Raised when an upload cannot go ahead, with a sentence worth showing. */
export class UploadError extends Error {}

/** A filename that survives a URL: no spaces, no accents, no surprises. */
function safeName(original: string): string {
  const dot = original.lastIndexOf(".");
  const stem = (dot === -1 ? original : original.slice(0, dot))
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const ext = dot === -1 ? "" : original.slice(dot).toLowerCase();
  // A timestamp and a random tail so re-uploading the same photograph never
  // silently overwrites the one already on a live page.
  const unique = `${Date.now().toString(36)}${Math.random()
    .toString(36)
    .slice(2, 7)}`;
  return `${stem || "file"}-${unique}${ext}`;
}

/**
 * Upload one file and return the URL to store.
 *
 * `folder` groups uploads so the bucket stays legible from the Supabase
 * dashboard — "hero", "slides", "products", "branding".
 */
export async function uploadMedia(
  file: File,
  folder: string,
  onProgress?: (fraction: number) => void
): Promise<{ url: string; kind: MediaKind }> {
  if (!supabaseConfigured || !supabase) {
    throw new UploadError(
      "The shop is not connected to its database, so there is nowhere to put this file."
    );
  }

  const kind = detectKind(file.name, file.type);
  if (!kind) {
    throw new UploadError(
      `${file.name} isn't a format this site can show. Use an image, video, GIF, Lottie .json, or a .glb / .gltf model.`
    );
  }

  const cap = UPLOAD_LIMITS[kind];
  if (file.size > cap) {
    const noun =
      kind === "model3d" ? "3D model" : MEDIA_LABELS[kind].toLowerCase();
    throw new UploadError(
      `${file.name} is ${formatBytes(file.size)} — keep ${noun} files under ${formatBytes(
        cap
      )} so the page still loads quickly.`
    );
  }

  onProgress?.(0);
  const path = `${folder}/${safeName(file.name)}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
    cacheControl: "31536000",
    contentType: file.type || undefined,
    upsert: false,
  });

  if (error) {
    /* The two failures worth naming, because the fix differs: one needs a
       sign-in, the other needs a smaller file or a bucket change. */
    if (/row-level security|unauthor|403/i.test(error.message)) {
      throw new UploadError(
        "Only the store owner can upload media. Sign in on the owner panel and try again."
      );
    }
    if (/exceeded the maximum|payload too large|413/i.test(error.message)) {
      throw new UploadError(
        `${file.name} is larger than the shop's upload limit.`
      );
    }
    throw new UploadError(`Upload failed: ${error.message}`);
  }
  onProgress?.(1);

  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  return { url: data.publicUrl, kind };
}

/** True if this URL points at the shop's own bucket. */
export function isStoredMedia(url: string | null | undefined): boolean {
  return Boolean(url && url.includes(`/storage/v1/object/public/${MEDIA_BUCKET}/`));
}

/** The path inside the bucket, or null for anything hosted elsewhere. */
export function storagePathOf(url: string | null | undefined): string | null {
  if (!isStoredMedia(url)) return null;
  const marker = `/storage/v1/object/public/${MEDIA_BUCKET}/`;
  return decodeURIComponent(url!.slice(url!.indexOf(marker) + marker.length));
}

/**
 * Remove a file the shop no longer references.
 *
 * Deliberately best-effort and never thrown from: a leftover file in a
 * bucket costs pennies, whereas failing the owner's edit because the tidy-up
 * afterwards did not work would cost them the edit.
 */
export async function deleteMedia(url: string | null | undefined): Promise<void> {
  const path = storagePathOf(url);
  if (!path || !supabase) return;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).remove([path]);
  if (error) console.warn("[media] could not remove", path, error.message);
}

/** True for the old inline encoding, so callers can offer to migrate it. */
export function isDataUrl(src: string | null | undefined): boolean {
  return Boolean(src && src.startsWith("data:"));
}

/** Turns a stored data URL back into a File, so old media can be re-uploaded. */
export function dataUrlToFile(dataUrl: string, name: string): File {
  const [header, body] = dataUrl.split(",");
  const mime = /data:([^;]+)/.exec(header)?.[1] ?? "application/octet-stream";
  const binary = atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new File([bytes], name, { type: mime });
}
