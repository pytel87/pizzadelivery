# Delivery Pizza & Grill Rakovník

Online menu and ordering for [pizzadelivery.cz](https://pizzadelivery.cz). It replaces the old WordPress/WooCommerce site.
Customers browse the menu and send an order (payment happens on delivery or pickup). Staff handle orders and edit the
menu, opening hours and delivery areas in `/admin`.

## Stack

| Part | What | Why |
| --- | --- | --- |
| App | Next.js 16 (App Router, Cache Components) on Vercel | One codebase for the site, the admin and the API. No plugins to patch. |
| Database | Neon Postgres (Vercel Marketplace) + Drizzle ORM | Menu, hours, delivery areas, settings and orders. |
| Images | Vercel Blob (public store) | Product photos. The admin resizes them in the browser before upload. |
| Auth | Single admin password + signed HTTP-only cookie (`jose`) | One restaurant, one login, no user database to leak. |
| E-mail | Resend + React Email | New-order alert to the staff addresses set in Nastavení, confirmation to the customer. |

### How it fits together

- **Public pages** (`/`, `/objednej-si`, `/kosik`, …) read everything through one cached function, `getSiteData()` in
  `src/lib/site-data.ts`. Because of that cache the pages are prerendered and served from the CDN. Every admin save
  calls `updateTag("site")`, so changes show up immediately. An hourly revalidation picks up date-based changes
  such as special opening days.
- **Cart** lives in the customer's `localStorage`. When an order is placed, `placeOrder()` in `src/lib/orders.ts`
  re-prices every line from the database and checks:
  - opening hours, special days and the pause switch,
  - the minimum order for the chosen village,
  - age confirmation for alcohol,
  - flood protection: max 3 orders per phone number in 5 minutes, plus a honeypot field and a minimum fill time.
- **E-mails** (`src/lib/email.ts`, templates in `src/emails/`) go out after the order is saved, without delaying the
  customer's response (`after()`). A failed e-mail never fails the order; the error is only logged. Staff alerts go to
  every address in Nastavení → "E-maily pro upozornění" and use the customer as reply-to. E-mail is required at
  checkout; the customer gets a confirmation (linking to the order page) and, if it happens, a decline or cancellation
  e-mail with the reason.
- **Opening-hours logic** is in `src/lib/hours.ts`. It is pure code used by both the browser (status badge, time
  slots) and the server (validation). All times are Europe/Prague.
- **Order page** `/objednavka/<id>` is a thank-you page with the usual delivery time. The customer does not wait
  for confirmation; the confirmation e-mail links back to it, and a declined or cancelled order shows the reason.
- **Admin dashboard** `/admin` polls for new orders every 8 s and shows them in "Nové" (the browser tab shows the
  count). Flow: new → accepted (one tap) or declined (the reason is e-mailed to the customer). Accepted orders can
  still be cancelled (customer e-mailed) and any order deleted. The owner also gets an e-mail for each new order.

## Design

The site follows the restaurant's printed menu: a white page, category bars in the menu's red `#bd1620`, green
`#00963f`, orange `#f8b133` and blue `#0087c9` with a white double rule, bold uppercase dish names, and prices
written as `139/199`. Dishes can have a sub-heading (Klasické / Oblíbené / Srdcovky). The hero photo is the one from
the old site and is stored in Blob. Its parallax uses CSS scroll-driven animations (`globals.css`): there is no
JavaScript, it is off for users who prefer reduced motion, and older browsers show a static photo.

## Admin sections

| Section | What it controls |
| --- | --- |
| Objednávky | New orders to accept or decline, today's handled orders, the pause switch for web orders. |
| Historie | Orders for any period (today, this/last week, this/last month, custom), totals and a per-day breakdown. |
| Jídla | Products, prices and variants (23/34 cm, samostatně/v menu…), photos, allergens and spiciness. "Skladem" marks an item sold out; "Zobrazeno" hides it. |
| Kategorie | Menu sections, their order and bar colour (the palette of the printed menu). "Týdenní jídla" is an ordinary category. |
| Otevírací doba | Weekly hours, last-order time, and exceptions (holidays, vacations, shorter days). |
| Rozvoz | Villages, minimum order and optional delivery fee. |
| Nastavení | Contact details, the home page photo, a banner announcement, the restaurant-hours text, staff e-mails, and switches for delivery and pickup. |

## Local development

```bash
pnpm install
vercel link                       # once, then:
vercel env pull .env.local        # DATABASE_URL, BLOB_READ_WRITE_TOKEN, …
# add ADMIN_PASSWORD and SESSION_SECRET to .env.local (see .env.example)
pnpm db:migrate
pnpm db:seed                      # only on an empty database
pnpm dev
```

`pnpm db:seed` loads the menu taken from the old site (`src/db/seed-data.json`) and uploads its photos (`seed/images`)
to Blob. It refuses to run on a database that already has a menu. `pnpm db:seed --reset` replaces the menu and keeps
orders.

After changing `src/db/schema.ts`: run `pnpm db:generate`, commit the new file in `drizzle/`, then run `pnpm db:migrate`.

## Deploying to Vercel

1. Import the Git repository as a new Vercel project. The framework is detected automatically.
2. Connect the existing Neon database and Blob store to the project (Storage tab). This sets `DATABASE_URL` and
   `BLOB_READ_WRITE_TOKEN`.
3. Add the remaining environment variables for Production (and Preview if wanted):
   - `ADMIN_PASSWORD`: a long password for the staff.
   - `SESSION_SECRET`: the output of `openssl rand -base64 32`.
   - `NEXT_PUBLIC_SITE_URL`: `https://pizzadelivery.cz` (used for links in e-mails).
   - `RESEND_API_KEY` (a send-only key is enough) and `EMAIL_FROM`, e.g. `Delivery Pizza & Grill Rakovník <objednavky@pizzadelivery.cz>`.
     The domain has to be verified in Resend (DNS records). Until then Resend only delivers to the Resend account's own
     address.
4. Deploy, then add the domain `pizzadelivery.cz` under Settings → Domains and update DNS at the registrar.
   Old WordPress dish and category URLs (`/produkt/*`, `/kategorie-produktu/*`) redirect to the order page
   (see `next.config.ts`); other old URLs return 404 and drop out of Google.
   (see `next.config.ts`).

Migrations are not run during the build. Run `pnpm db:migrate` against the production database after a schema change,
before deploying the code that needs it.

## Before go-live checklist

- [ ] Client reviews the simplified terms (`/obchodni-podminky`) and fills in the e-mail address in Nastavení.
- [ ] Check the allergen numbers per dish. They were copied from the old allergen page, which grouped dishes coarsely.
- [ ] Verify `pizzadelivery.cz` in Resend, set `EMAIL_FROM`, and fill in the staff e-mails in Nastavení.
- [ ] Set a strong `ADMIN_PASSWORD` in Vercel (the local one is for development only).
- [ ] On the kitchen tablet or the owner's phone, open `/admin` and log in (the session lasts 30 days).
- [ ] Optional: add a Vercel Firewall rate-limit rule for `POST /kosik` and `/admin/login`.
