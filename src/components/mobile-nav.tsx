"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";

const LINKS = [
  { href: "/objednej-si", label: "Objednat", hint: "Rozvoz a osobní odběr" },
  { href: "/restaurace", label: "Restaurace", hint: "Jídelní lístek, nápoje, otevírací doba" },
  { href: "/kontakt", label: "Kontakt", hint: "Adresa, otevírací doba, rozvoz" },
];

// Hamburger menu for phones and tablets: the header there only has room for
// the logo and the cart, so all other links live in this panel.
export function MobileNav({ phone, phoneHref }: { phone: string; phoneHref: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const panelId = useId();

  // Close when the page changes (also covers the browser back button).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    document.documentElement.dataset.navOpen = "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      delete document.documentElement.dataset.navOpen;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Zavřít nabídku" : "Otevřít nabídku"}
        className="grid size-11 place-items-center rounded-full hover:bg-surface"
      >
        <BurgerIcon open={open} />
      </button>

      {open && (
        <>
          <div className="fixed inset-x-0 top-[78px] bottom-0 bg-black/40 sm:top-[86px]" onClick={() => setOpen(false)} aria-hidden />
          <nav
            id={panelId}
            aria-label="Hlavní nabídka"
            className="absolute inset-x-0 top-full max-h-[calc(100dvh-78px)] overflow-y-auto overscroll-contain border-t border-line bg-white shadow-xl sm:max-h-[calc(100dvh-86px)]"
          >
            <ul className="mx-auto max-w-6xl divide-y divide-line px-4">
              {LINKS.map((l) => {
                const active = pathname.startsWith(l.href);
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className="flex items-center justify-between gap-4 py-4"
                    >
                      <span>
                        <span className={`block text-lg font-extrabold uppercase ${active ? "text-accent" : ""}`}>{l.label}</span>
                        <span className="block text-sm text-muted">{l.hint}</span>
                      </span>
                      <span aria-hidden className="text-xl text-muted">
                        ›
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mx-auto max-w-6xl px-4 pt-2 pb-5">
              <a href={phoneHref} className="btn-primary w-full py-3.5 text-base">
                Zavolat {phone}
              </a>
            </div>
          </nav>
        </>
      )}
    </div>
  );
}

function BurgerIcon({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
    </svg>
  );
}

// Same look as the button, shown until MobileNav (which reads the URL) has rendered.
export function MobileNavPlaceholder() {
  return (
    <div className="grid size-11 place-items-center lg:hidden" aria-hidden>
      <BurgerIcon open={false} />
    </div>
  );
}
