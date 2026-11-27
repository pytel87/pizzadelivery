import "server-only";
import { del, put } from "@vercel/blob";

// Vercel Functions accept request bodies up to 4.5 MB.
const MAX_BYTES = 4 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export async function uploadImage(file: File, folder: "products" | "site" | "jidelni-listek") {
  const ext = TYPES[file.type];
  if (!ext) throw new Error("Nahrajte obrázek ve formátu JPG, PNG nebo WebP.");
  if (file.size > MAX_BYTES) throw new Error("Obrázek je příliš velký (max 4 MB).");
  const blob = await put(`${folder}/image.${ext}`, file, {
    access: "public",
    contentType: file.type,
    addRandomSuffix: true,
  });
  return blob.url;
}

// Best effort: an orphaned image costs almost nothing, a failed save would.
export async function deleteImage(url: string | null | undefined) {
  if (!url || !url.includes(".blob.vercel-storage.com/")) return;
  try {
    await del(url);
  } catch (err) {
    console.warn("Failed to delete blob", url, err);
  }
}
