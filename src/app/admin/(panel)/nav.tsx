"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Objednávky" },
  { href: "/admin/historie", label: "Historie" },
  { href: "/admin/produkty", label: "Jídla" },
  { href: "/admin/kategorie", label: "Kategorie" },
  { href: "/admin/jidelni-listek", label: "Jídelní lístek" },
  { href: "/admin/oteviraci-doba", label: "Otevírací doba" },
  { href: "/admin/rozvoz", label: "Rozvoz" },
  { href: "/admin/nastaveni", label: "Nastavení" },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="flex shrink-0 gap-1 text-sm">
      {LINKS.map((l) => {
        const active = l.href === "/admin" ? pathname === "/admin" : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`rounded-full px-3 py-1.5 whitespace-nowrap ${active ? "bg-fg text-bg" : "text-muted hover:text-fg"}`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
