"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

// Pages of the printed menu: a thumbnail grid that opens a full-screen viewer.
// The viewer fits a page to the screen; swipe / arrows / keys change pages and
// a tap zooms to the scan's real resolution for reading (tap again to fit).
export function MenuGallery({ pages }: { pages: string[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {pages.map((url, i) => (
          <li key={url}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              className="group block w-full overflow-hidden rounded-md border border-line bg-white shadow-sm transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
              aria-label={`Otevřít stranu ${i + 1} z ${pages.length}`}
            >
              <Image
                src={url}
                alt=""
                width={0}
                height={0}
                sizes="(min-width: 1024px) 190px, (min-width: 640px) 33vw, 50vw"
                priority={i < 2}
                className="h-auto w-full transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </button>
            <p className="mt-1.5 text-center text-xs text-muted">Strana {i + 1}</p>
          </li>
        ))}
      </ul>
      {open !== null && <Viewer pages={pages} start={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function Viewer({ pages, start, onClose }: { pages: string[]; start: number; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState(start);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  // Preload the neighbouring pages so swiping feels instant.
  useEffect(() => {
    for (const i of [index - 1, index + 1]) {
      if (pages[i]) new window.Image().src = pages[i];
    }
  }, [index, pages]);

  // After zooming in, scroll so the tapped spot stays under the finger.
  useEffect(() => {
    const el = scrollRef.current;
    if (!zoom || !el) return;
    el.scrollLeft = zoom.x * el.scrollWidth - el.clientWidth / 2;
    el.scrollTop = zoom.y * el.scrollHeight - el.clientHeight / 2;
  }, [zoom]);

  const go = useCallback(
    (delta: number) => {
      setZoom(null);
      setIndex((i) => Math.min(pages.length - 1, Math.max(0, i + delta)));
    },
    [pages.length],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  function onPointerDown(e: React.PointerEvent) {
    pointer.current = { x: e.clientX, y: e.clientY };
  }

  function onPointerUp(e: React.PointerEvent<HTMLImageElement>) {
    const startPoint = pointer.current;
    pointer.current = null;
    if (!startPoint) return;
    const dx = e.clientX - startPoint.x;
    const dy = e.clientY - startPoint.y;
    if (zoom) {
      // While zoomed, dragging pans (native scroll); only a clean tap zooms out.
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) setZoom(null);
      return;
    }
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      go(dx < 0 ? 1 : -1);
    } else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
      const rect = e.currentTarget.getBoundingClientRect();
      setZoom({ x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height });
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-label="Jídelní lístek"
      autoFocus
      tabIndex={-1}
      className="m-0 h-dvh max-h-none w-screen max-w-none overscroll-none bg-black/95 p-0 text-white outline-none backdrop:bg-black/80"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-2 px-3 py-2 sm:px-5">
          <span className="text-sm font-semibold tabular-nums">
            {index + 1} / {pages.length}
          </span>
          <span className="hidden text-xs text-white/60 sm:inline">
            {zoom ? "Klepnutím zmenšíte" : "Klepnutím přiblížíte · šipkami listujete"}
          </span>
          <button
            type="button"
            onClick={() => setZoom(zoom ? null : { x: 0.5, y: 0.3 })}
            className="ml-auto grid size-10 place-items-center rounded-full bg-white/10 text-lg hover:bg-white/20"
            aria-label={zoom ? "Zmenšit" : "Přiblížit"}
          >
            {zoom ? "−" : "+"}
          </button>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="grid size-10 place-items-center rounded-full bg-white/10 text-xl hover:bg-white/20"
            aria-label="Zavřít"
          >
            ×
          </button>
        </div>

        <div
          ref={scrollRef}
          className={`relative min-h-0 flex-1 overscroll-none ${zoom ? "overflow-auto" : "flex items-center justify-center overflow-hidden px-2 pb-2 sm:px-16"}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- full-resolution scan, shown at natural size when zoomed */}
          <img
            key={pages[index]}
            src={pages[index]}
            alt={`Jídelní lístek – strana ${index + 1}`}
            draggable={false}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            className={
              zoom
                ? "mx-auto block h-auto max-w-none cursor-zoom-out bg-white"
                : "max-h-full max-w-full cursor-zoom-in touch-pan-y bg-white object-contain select-none"
            }
          />
          {!zoom && (
            <>
              <NavButton side="left" disabled={index === 0} onClick={() => go(-1)} />
              <NavButton side="right" disabled={index === pages.length - 1} onClick={() => go(1)} />
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}

function NavButton({ side, disabled, onClick }: { side: "left" | "right"; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={side === "left" ? "Předchozí strana" : "Další strana"}
      className={`absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-2xl text-white shadow transition-opacity hover:bg-black/80 disabled:opacity-0 ${
        side === "left" ? "left-2 sm:left-4" : "right-2 sm:right-4"
      }`}
    >
      {side === "left" ? "‹" : "›"}
    </button>
  );
}
