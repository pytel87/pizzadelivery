"use client";

import { useRef, useState, useTransition } from "react";
import { addMenuImage, moveMenuImage, removeAllMenuImages, removeMenuImage } from "../../actions";

const UPLOAD_LIMIT = 3.8 * 1024 * 1024;
const MAX_SIDE = 5000;

function canvasToFile(canvas: HTMLCanvasElement, name: string, type: "image/png" | "image/jpeg", quality?: number) {
  return new Promise<File | null>((resolve) =>
    canvas.toBlob((blob) => resolve(blob ? new File([blob], name, { type }) : null), type, quality),
  );
}

// Menu scans need full detail to stay readable: keep PNG (sharp text) when it
// fits the upload limit, otherwise fall back to JPEG and, if needed, scale down.
async function encode(canvas: HTMLCanvasElement, baseName: string): Promise<File> {
  const png = await canvasToFile(canvas, `${baseName}.png`, "image/png");
  if (png && png.size <= UPLOAD_LIMIT) return png;
  let source = canvas;
  for (let quality = 0.9; ; quality -= 0.1) {
    const jpeg = await canvasToFile(source, `${baseName}.jpg`, "image/jpeg", quality);
    if (jpeg && (jpeg.size <= UPLOAD_LIMIT || quality < 0.6)) return jpeg;
    const smaller = document.createElement("canvas");
    smaller.width = Math.round(source.width * 0.85);
    smaller.height = Math.round(source.height * 0.85);
    smaller.getContext("2d")!.drawImage(source, 0, 0, smaller.width, smaller.height);
    source = smaller;
  }
}

// Uploads the page as-is when it fits; oversized scans are scaled down so the
// request stays under the server limit.
async function prepare(file: File): Promise<File> {
  if (file.size <= UPLOAD_LIMIT) return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return encode(canvas, file.name.replace(/\.\w+$/, ""));
}

export function MenuCardManager({ images }: { images: string[] }) {
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ error?: string; message?: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    // Several pages can be picked at once; they are added in file-name order (strana-1, strana-2…).
    const files = [...(e.target.files ?? [])].sort((a, b) =>
      a.name.localeCompare(b.name, "cs", { numeric: true }),
    );
    e.target.value = "";
    if (files.length === 0) return;
    startTransition(async () => {
      try {
        for (const [i, file] of files.entries()) {
          setStatus({ message: files.length > 1 ? `Nahrávám ${i + 1} / ${files.length}…` : "Nahrávám…" });
          const formData = new FormData();
          formData.set("image", await prepare(file));
          const result = await addMenuImage(null, formData);
          if (result?.error) {
            setStatus({ error: `${file.name}: ${result.error}` });
            return;
          }
        }
        setStatus({ message: files.length > 1 ? `Přidáno ${files.length} stran ✓` : "Strana přidána ✓" });
      } catch {
        setStatus({ error: "Obrázek se nepodařilo zpracovat. Zkuste JPG nebo PNG." });
      }
    });
  }

  return (
    <div className="space-y-4">
      {images.length === 0 && <p className="rounded-xl bg-surface p-4 text-sm text-muted">Zatím žádný obrázek.</p>}
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {images.map((url, i) => (
          <li key={url} className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-3">
            <a href={url} target="_blank" rel="noopener noreferrer" className="block">
              {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of an arbitrary-size scan */}
              <img src={url} alt={`Strana ${i + 1}`} className="h-48 w-full rounded border border-line bg-white object-contain" />
            </a>
            <div className="flex items-center gap-1 text-sm">
              <span className="mr-auto font-semibold text-muted">Strana {i + 1}</span>
              <button
                type="button"
                className="grid size-8 place-items-center rounded-lg hover:bg-surface-2 disabled:opacity-30"
                disabled={pending || i === 0}
                onClick={() => startTransition(() => moveMenuImage(url, -1))}
                aria-label="Posunout dopředu"
                title="Posunout dopředu"
              >
                ←
              </button>
              <button
                type="button"
                className="grid size-8 place-items-center rounded-lg hover:bg-surface-2 disabled:opacity-30"
                disabled={pending || i === images.length - 1}
                onClick={() => startTransition(() => moveMenuImage(url, 1))}
                aria-label="Posunout dozadu"
                title="Posunout dozadu"
              >
                →
              </button>
              <button
                type="button"
                className="grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-accent"
                disabled={pending}
                onClick={() => confirm(`Odebrat stranu ${i + 1}?`) && startTransition(() => removeMenuImage(url))}
                aria-label="Odebrat"
                title="Odebrat"
              >
                ✕
              </button>
            </div>
          </li>
        ))}
      </ol>

      <div className="space-y-3 rounded-2xl border border-dashed border-line p-4">
        <div className="flex flex-wrap items-end gap-3">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={onFiles}
          />
          <button type="button" className="btn-primary" disabled={pending} onClick={() => inputRef.current?.click()}>
            + Přidat strany
          </button>
          {images.length > 0 && (
            <button
              type="button"
              className="ml-auto text-sm text-muted hover:text-accent"
              disabled={pending}
              onClick={() =>
                confirm("Odebrat všechny strany jídelního lístku?") && startTransition(() => removeAllMenuImages())
              }
            >
              Odebrat vše
            </button>
          )}
        </div>
        <p className="text-xs text-muted">
          Každá strana lístku jako samostatný obrázek (JPG, PNG nebo WebP). Můžete vybrat více souborů najednou –
          přidají se na konec v pořadí podle názvu souboru.
        </p>
        {status?.error && <p className="text-sm text-accent">{status.error}</p>}
        {status?.message && <p className="text-sm text-ok">{status.message}</p>}
      </div>
    </div>
  );
}
