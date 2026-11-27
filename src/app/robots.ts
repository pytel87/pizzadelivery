import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private or per-customer pages; they are also marked noindex.
      disallow: ["/admin", "/api/", "/kosik", "/objednavka/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
