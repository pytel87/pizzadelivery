// Public base URL of the site: the custom domain once it is set, otherwise the
// Vercel production URL, otherwise local dev. Used for canonical links,
// sitemap, structured data and links in e-mails.
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/$/, "");
