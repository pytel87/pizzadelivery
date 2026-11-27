import type { Metadata } from "next";
import { getSiteData } from "@/lib/site-data";

export const metadata: Metadata = { title: "Obchodní podmínky", alternates: { canonical: "/obchodni-podminky" } };

// NOTE: simplified terms for an order-only (pay on delivery) shop.
// The operator should have them reviewed before launch.
export default async function TermsPage() {
  const { settings } = await getSiteData();

  return (
    <div className="mx-auto max-w-3xl px-4">
      <h1 className="display pt-10 pb-6 text-6xl sm:text-7xl">Obchodní podmínky</h1>
      <div className="space-y-6 leading-relaxed text-fg/90 [&_h2]:display [&_h2]:text-3xl [&_h2]:text-fg">
        <section>
          <h2>1. Provozovatel</h2>
          <p>
            Provozovatelem webu a prodejcem je {settings.operator}, provozovna {settings.address}, telefon{" "}
            {settings.phone}
            {settings.email && `, e-mail ${settings.email}`}.
          </p>
        </section>
        <section>
          <h2>2. Objednávka</h2>
          <p>
            Objednávku lze učinit prostřednictvím webu nebo telefonicky. Odesláním objednávky přes web zákazník
            potvrzuje, že se seznámil s těmito podmínkami. Kupní smlouva vzniká potvrzením objednávky provozovatelem,
            o kterém je zákazník informován na stránce objednávky, případně telefonicky. Provozovatel si vyhrazuje
            právo objednávku odmítnout, zejména při vyčerpání surovin, mimo provozní dobu nebo při podezření na
            neseriózní objednávku.
          </p>
        </section>
        <section>
          <h2>3. Cena a platba</h2>
          <p>
            Ceny uvedené na webu jsou konečné včetně DPH. Platba probíhá při převzetí zboží. Online platba
            prostřednictvím webu není možná.
          </p>
        </section>
        <section>
          <h2>4. Doručení a převzetí</h2>
          <p>
            Rozvoz zajišťujeme v uvedených obcích za podmínek (minimální hodnota objednávky) zveřejněných na webu.
            Uvedený čas doručení je orientační. Objednávku si lze také vyzvednout osobně na provozovně. Prodej
            alkoholických nápojů osobám mladším 18 let je zakázán, kurýr může požádat o prokázání věku.
          </p>
        </section>
        <section>
          <h2>5. Zrušení objednávky a reklamace</h2>
          <p>
            Vzhledem k tomu, že jde o pokrmy připravované na objednávku a podléhající rychlé zkáze, nelze od
            smlouvy odstoupit po zahájení přípravy. Změnu nebo zrušení objednávky prosím řešte telefonicky co
            nejdříve. Případné vady (chybějící nebo nesprávná položka) reklamujte ihned při převzetí nebo
            telefonicky.
          </p>
        </section>
        <section>
          <h2>6. Osobní údaje a cookies</h2>
          <p>
            Údaje uvedené v objednávce (jméno, telefon, adresa, e-mail) zpracováváme výhradně za účelem vyřízení a
            doručení objednávky na základě plnění smlouvy a uchováváme je po dobu nezbytně nutnou. Údaje
            nepředáváme třetím stranám kromě poskytovatelů hostingu. Web nepoužívá reklamní ani analytické cookies;
            obsah košíku a vyplněné kontaktní údaje se ukládají pouze ve vašem prohlížeči.
          </p>
        </section>
      </div>
    </div>
  );
}
