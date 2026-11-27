import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: { path: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" | "yearly" }[] = [
    { path: "", priority: 1, changeFrequency: "weekly" },
    { path: "/objednej-si", priority: 0.9, changeFrequency: "daily" },
    { path: "/restaurace", priority: 0.7, changeFrequency: "monthly" },
    { path: "/kontakt", priority: 0.6, changeFrequency: "monthly" },
    { path: "/seznam-alergenu", priority: 0.3, changeFrequency: "monthly" },
    { path: "/obchodni-podminky", priority: 0.1, changeFrequency: "yearly" },
  ];
  return pages.map(({ path, priority, changeFrequency }) => ({ url: `${SITE_URL}${path}`, priority, changeFrequency }));
}
