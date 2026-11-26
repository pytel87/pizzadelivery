import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { logout } from "../actions";
import { AdminNav } from "./nav";

export const metadata: Metadata = { title: "Administrace", robots: { index: false } };

// Admin screens always read the session and live data; let them block on the server.
export const instant = false;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-4 overflow-x-auto px-4 py-3 [scrollbar-width:none]">
          <Link href="/admin" className="display shrink-0 text-2xl">
            Admin
          </Link>
          <AdminNav />
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <Link href="/" target="_blank" className="btn-ghost px-3 py-1.5 text-xs">
              Web ↗
            </Link>
            <form action={logout}>
              <button className="btn-ghost px-3 py-1.5 text-xs">Odhlásit</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-surface" />}>
          <Guard>{children}</Guard>
        </Suspense>
      </main>
    </div>
  );
}

async function Guard({ children }: { children: React.ReactNode }) {
  await connection();
  await requireAdmin();
  return children;
}
