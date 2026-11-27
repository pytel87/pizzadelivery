import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Browser console forwarding writes to .next/dev/logs, which the dev watcher
  // picked up as a change and reloaded open tabs in a loop (Next 16.4 dev only).
  logging: { browserToTerminal: false },
  experimental: {
    // Admin image uploads (resized in the browser first, this is just headroom).
    serverActions: { bodySizeLimit: "4mb" },
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
  // Old WordPress dish and category URLs still appear in Google results;
  // send those visitors to the order page until the index catches up.
  async redirects() {
    return [
      { source: "/produkt/:slug*", destination: "/objednej-si", permanent: true },
      { source: "/kategorie-produktu/pizza", destination: "/objednej-si#pizzy", permanent: true },
      { source: "/kategorie-produktu/:slug", destination: "/objednej-si#:slug", permanent: true },
    ];
  },
};

export default nextConfig;
