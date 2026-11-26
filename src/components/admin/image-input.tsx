"use client";

import { useRef, useState } from "react";

const DEFAULT_MAX_SIDE = 1200;

// Downscales the photo in the browser before upload: phone photos are often
// 5–10 MB, the menu needs ~200 KB.
async function resize(file: File, maxSide: number): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
  if (!blob) return file;
  return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
}

export function ImageInput({
  name,
  currentUrl,
  maxSide = DEFAULT_MAX_SIDE,
  hint = "Ideálně čtvercová fotka na černém pozadí.",
}: {
  name: string;
  currentUrl: string | null;
  maxSide?: number;
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(currentUrl);
  const [removed, setRemoved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const resized = await resize(file, maxSide);
      const dt = new DataTransfer();
      dt.items.add(resized);
      e.target.files = dt.files;
      setPreview(URL.createObjectURL(resized));
      setRemoved(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-4">
      <div className="relative size-28 shrink-0 overflow-hidden rounded-xl border border-line bg-black">
        {preview && !removed ? (
          // eslint-disable-next-line @next/next/no-img-element -- local object URLs
          <img src={preview} alt="" className="size-full object-cover" />
        ) : (
          <div className="grid size-full place-items-center text-xs text-muted">bez obrázku</div>
        )}
      </div>
      <div className="space-y-2 text-sm">
        <input ref={inputRef} type="file" name={name} accept="image/jpeg,image/png,image/webp" onChange={onChange} className="hidden" />
        <button type="button" className="btn-ghost" onClick={() => inputRef.current?.click()} disabled={busy}>
          {busy ? "Zpracovávám…" : preview && !removed ? "Změnit obrázek" : "Nahrát obrázek"}
        </button>
        {preview && !removed && (
          <button
            type="button"
            className="block text-xs text-muted underline"
            onClick={() => {
              setRemoved(true);
              if (inputRef.current) inputRef.current.value = "";
            }}
          >
            Odebrat obrázek
          </button>
        )}
        <input type="hidden" name="removeImage" value={removed ? "true" : ""} />
        <p className="text-xs text-muted">{hint}</p>
      </div>
    </div>
  );
}
