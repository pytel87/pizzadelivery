import Image from "next/image";

// Full-bleed photo with a parallax drift (CSS scroll-driven animation, see globals.css).
// "hero" drifts while the page scrolls past the top screen, "band" while the
// section itself crosses the viewport.
export function ParallaxPhoto({
  src,
  variant,
  priority = false,
  className,
  children,
}: {
  src: string | null;
  variant: "hero" | "band";
  priority?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`relative isolate overflow-hidden bg-fg text-white ${className ?? ""}`}>
      {src && (
        <div
          className={
            variant === "hero"
              ? "parallax-hero absolute inset-0 -z-10"
              : "parallax-band absolute inset-x-0 -top-[12%] -z-10 h-[124%]"
          }
        >
          <Image src={src} alt="" fill priority={priority} sizes="100vw" className="object-cover" />
        </div>
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/80 via-black/55 to-black/15" />
      {children}
    </section>
  );
}
