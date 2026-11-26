// Building blocks that mimic the restaurant's printed menu.

// Colours of the printed menu first, then extra ones that still read well with white text.
export const MENU_COLORS = [
  { value: "#bd1620", label: "Červená" },
  { value: "#e30514", label: "Jasně červená" },
  { value: "#00963f", label: "Zelená" },
  { value: "#f8b133", label: "Oranžová" },
  { value: "#0087c9", label: "Modrá" },
  { value: "#141414", label: "Černá" },
  { value: "#7a1f3d", label: "Vínová" },
  { value: "#d6336c", label: "Růžová" },
  { value: "#e8590c", label: "Tmavě oranžová" },
  { value: "#6b4226", label: "Hnědá" },
  { value: "#5f7a1f", label: "Olivová" },
  { value: "#00838f", label: "Tyrkysová" },
  { value: "#1f3a68", label: "Tmavě modrá" },
  { value: "#6a3d9a", label: "Fialová" },
  { value: "#5b5b5b", label: "Šedá" },
];

// Solid coloured section bar, like the section headers of the printed menu.
export function CategoryBar({
  title,
  color,
  note,
  as: Tag = "h2",
  id,
}: {
  title: string;
  color: string;
  note?: string | null;
  as?: "h1" | "h2" | "h3";
  id?: string;
}) {
  return (
    <div
      className="flex items-baseline justify-between gap-4 rounded-md px-4 py-2.5 text-white sm:px-5"
      style={{ backgroundColor: color }}
    >
      <Tag id={id} className="text-xl leading-none font-extrabold tracking-tight uppercase sm:text-2xl">
        {title}
      </Tag>
      {note && <span className="text-right text-sm italic opacity-95">{note}</span>}
    </div>
  );
}

// The four colours of the printed menu as a thin decorative stripe.
export function MenuStripe({ className }: { className?: string }) {
  return (
    <div aria-hidden className={`grid h-1.5 grid-cols-4 ${className ?? ""}`}>
      <span className="bg-menu-red" />
      <span className="bg-menu-orange" />
      <span className="bg-menu-green" />
      <span className="bg-menu-blue" />
    </div>
  );
}

export function Chili({ level, className }: { level: number; className?: string }) {
  if (level <= 0) return null;
  return (
    <span className={`inline-flex shrink-0 items-end ${className ?? ""}`} role="img" aria-label={`Pálivost ${level} ze 3`} title={`Pálivost ${level}/3`}>
      {Array.from({ length: level }, (_, i) => (
        <svg key={i} viewBox="0 0 12 24" className="-ml-0.5 h-[1.15em] w-auto first:ml-0" aria-hidden>
          <path d="M6.4 6.2c2.9.2 4 3.2 3.4 7-.7 4.9-3.6 9.2-6.6 10.3 1.5-2.6 2-6.1 1.4-9.4C4 10.3 3.7 6 6.4 6.2z" fill="#e30514" />
          <path d="M6.3 6.4c-.1-2 .7-3.6 2.4-4.7" stroke="#00963f" strokeWidth="1.7" fill="none" strokeLinecap="round" />
        </svg>
      ))}
    </span>
  );
}
