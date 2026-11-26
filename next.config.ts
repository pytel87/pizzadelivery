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
  // Keep links from the old WordPress site (Google, Facebook, bookmarks) working.
  async redirects() {
    return [
      { source: "/jidelni-listek", destination: "/objednej-si", permanent: true },
      { source: "/produkt/:slug*", destination: "/objednej-si", permanent: true },
      { source: "/restaurace", destination: "/kontakt", permanent: true },
      { source: "/checkout", destination: "/kosik", permanent: true },
      { source: "/pokladna", destination: "/kosik", permanent: true },
      { source: "/zasady-cookies-eu", destination: "/obchodni-podminky", permanent: true },
      { source: "/wp-admin/:path*", destination: "/admin", permanent: false },
      { source: "/wp-login.php", destination: "/admin", permanent: false },
    ];
  },
};

export default nextConfig;
