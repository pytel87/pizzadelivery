import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Fragment, Suspense } from "react";
import { CartButton, MobileCartBar } from "@/components/cart-button";
import { MenuStripe } from "@/components/menu-ui";
import { MobileNav, MobileNavPlaceholder } from "@/components/mobile-nav";
import { formatDayRange, telHref } from "@/lib/format";
import { groupWeeklyHours } from "@/lib/hours";
import { getSiteData } from "@/lib/site-data";

// Link previews (Facebook, WhatsApp, Google) use the hero photo.
export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSiteData();
  const images = settings.heroImageUrl ? [{ url: settings.heroImageUrl, alt: settings.businessName }] : undefined;
  return {
    openGraph: { locale: "cs_CZ", type: "website", siteName: settings.businessName, images },
    twitter: { card: "summary_large_image", images },
  };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { settings, hours } = await getSiteData();

  return (
    <div className="flex min-h-dvh flex-col">
      {settings.announcement && (
        <div className="bg-accent px-4 py-2 text-center text-sm font-semibold text-accent-fg">
          {settings.announcement}
        </div>
      )}
      <header className="sticky top-0 z-30 bg-white">
        <div className="mx-auto flex h-18 max-w-6xl items-center gap-3 px-4 sm:h-20 sm:gap-4">
          <Link href="/" className="flex shrink-0 items-center" aria-label="Delivery Pizza & Grill Rakovník – úvod">
            <Image
              src="/logo.png"
              alt="Delivery Pizza & Grill Rakovník"
              width={662}
              height={154}
              priority
              className="h-11 w-auto min-[400px]:h-12 sm:h-14"
            />
          </Link>
          <nav className="ml-auto flex items-center gap-1 text-sm font-semibold sm:gap-2">
            {/* Phones get these links from the ☰ panel (MobileNav); there is no room next to the logo. */}
            <Link href="/objednej-si" className="hidden rounded-full px-3 py-2 uppercase hover:bg-surface sm:block">
              Objednat
            </Link>
            <Link href="/restaurace" className="hidden rounded-full px-3 py-2 uppercase hover:bg-surface lg:block">
              Restaurace
            </Link>
            <Link href="/kontakt" className="hidden rounded-full px-3 py-2 uppercase hover:bg-surface sm:block">
              Kontakt
            </Link>
            <a href={telHref(settings.phone)} className="hidden rounded-full px-3 py-2 hover:bg-surface lg:block">
              {settings.phone}
            </a>
            <CartButton />
            {/* MobileNav reads the URL, which must sit behind Suspense for prerendering. */}
            <Suspense fallback={<MobileNavPlaceholder />}>
              <MobileNav phone={settings.phone} phoneHref={telHref(settings.phone)} />
            </Suspense>
          </nav>
        </div>
        <MenuStripe />
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-20 bg-surface pb-24 text-sm sm:pb-0">
        <MenuStripe />
        <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-10 px-4 py-12 sm:grid-cols-3">
          <div>
            <FooterHeading>{settings.businessName}</FooterHeading>
            <p className="text-muted">{settings.address}</p>
            <a href={telHref(settings.phone)} className="mt-3 block text-lg font-extrabold hover:text-accent">
              {settings.phone}
            </a>
            {settings.email && (
              <a href={`mailto:${settings.email}`} className="mt-1 block text-muted hover:text-fg">
                {settings.email}
              </a>
            )}
          </div>

          <div>
            <FooterHeading>Rozvoz a objednávky</FooterHeading>
            <dl className="grid grid-cols-[3.5rem_auto] gap-x-4 gap-y-1.5 text-muted tabular-nums">
              {groupWeeklyHours(hours).map((g) => (
                <Fragment key={g.from}>
                  <dt>{formatDayRange(g.from, g.to, true)}</dt>
                  <dd>{g.isOpen ? `${g.opensAt}–${g.closesAt}` : "zavřeno"}</dd>
                </Fragment>
              ))}
            </dl>
            <FooterHeading className="mt-6">Restaurace</FooterHeading>
            <p className="whitespace-pre-line text-muted">{settings.restaurantHours}</p>
          </div>

          <div>
            <FooterHeading>Informace</FooterHeading>
            <ul className="space-y-1.5 text-muted">
              <li><Link href="/objednej-si" className="hover:text-fg">Objednat online</Link></li>
              <li><Link href="/restaurace" className="hover:text-fg">Restaurace a jídelní lístek</Link></li>
              <li><Link href="/kontakt" className="hover:text-fg">Kontakt a rozvoz</Link></li>
              <li><Link href="/seznam-alergenu" className="hover:text-fg">Seznam alergenů</Link></li>
              <li><Link href="/obchodni-podminky" className="hover:text-fg">Obchodní podmínky</Link></li>
              {settings.facebookUrl && (
                <li><a href={settings.facebookUrl} target="_blank" rel="noopener noreferrer" className="hover:text-fg">Facebook</a></li>
              )}
              {settings.instagramUrl && (
                <li><a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:text-fg">Instagram</a></li>
              )}
            </ul>
          </div>
        </div>
        <div className="border-t border-line">
          <p className="mx-auto max-w-6xl px-4 py-4 text-xs text-muted">Provozovatel: {settings.operator}</p>
        </div>
      </footer>
      <Suspense fallback={null}>
        <MobileCartBar />
      </Suspense>
    </div>
  );
}

function FooterHeading({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={`mb-3 font-extrabold tracking-wide uppercase ${className ?? ""}`}>{children}</p>;
}
