import type { Metadata, Viewport } from "next";
import { Inter, Oswald } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter" });
// Oswald is the closest free match to the lettering of the restaurant's logo.
const oswald = Oswald({ subsets: ["latin", "latin-ext"], variable: "--font-oswald" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://pizzadelivery.cz"),
  title: {
    default: "Delivery Pizza & Grill Rakovník – rozvoz pizzy a burgerů",
    template: "%s | Delivery Pizza Rakovník",
  },
  description:
    "Pizza, burgery, zapékané noky a grilovaná jídla s rozvozem po Rakovníku a okolí. Objednejte online.",
  openGraph: { locale: "cs_CZ", type: "website", siteName: "Delivery Pizza & Grill Rakovník" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="cs" className={`${inter.variable} ${oswald.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
