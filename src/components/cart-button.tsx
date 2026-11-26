"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "@/lib/cart-store";
import { formatPrice } from "@/lib/format";

export function CartButton() {
  const { count, subtotal } = useCart();
  return (
    <Link
      href="/kosik"
      className="relative inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-fg transition-colors hover:bg-accent-hover"
    >
      <CartIcon />
      <span className="hidden sm:inline">{count > 0 ? formatPrice(subtotal) : "Košík"}</span>
      {count > 0 && (
        <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-fg text-xs font-bold text-bg">
          {count}
        </span>
      )}
    </Link>
  );
}

// Sticky bottom bar on phones so the cart is always one tap away while browsing the menu.
export function MobileCartBar() {
  const { count, subtotal } = useCart();
  const pathname = usePathname();
  if (count === 0 || pathname.startsWith("/kosik") || pathname.startsWith("/objednavka")) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 p-3 backdrop-blur sm:hidden">
      <Link href="/kosik" className="btn-primary w-full py-3 text-base">
        <CartIcon />
        Košík ({count}) · {formatPrice(subtotal)}
      </Link>
    </div>
  );
}

function CartIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="10" cy="20" r="1.3" fill="currentColor" />
      <circle cx="17" cy="20" r="1.3" fill="currentColor" />
    </svg>
  );
}
