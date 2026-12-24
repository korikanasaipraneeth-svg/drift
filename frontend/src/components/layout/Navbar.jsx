"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, ShoppingBag, Menu, User, ArrowUpRight, X, Loader2 } from "lucide-react";

const heroLinks = [
  { label: "Home", href: "#home", active: true },
  { label: "Shop", href: "#shop" },
  { label: "Collections", href: "#collections" },
  { label: "About", href: "#about" },
  { label: "Contact", href: "#contact" },
];

const shopLinks = [
  { label: "HOME", href: "#home" },
  { label: "SHOP", href: "#shop", active: true },
  { label: "COLLECTIONS", href: "#collections" },
  { label: "ABOUT", href: "#about" },
  { label: "CONTACT", href: "#contact" },
];

function LogoMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 2 L13.8 9.2 21 11 13.8 12.8 12 20 10.2 12.8 3 11 10.2 9.2 Z"
        fill="currentColor"
      />
    </svg>
  );
}

export default function Navbar({ variant = "hero", cartCount = 2 }) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [navigatingTo, setNavigatingTo] = useState(null);

  const handleAuthNav = (e, path, key) => {
    e.preventDefault();
    if (navigatingTo) return;
    setNavigatingTo(key);
    setMobileOpen(false);
    setTimeout(() => {
      router.push(path);
    }, 260);
  };

  if (variant === "shop") {
    return (
      <nav className="flex items-center justify-between px-8 py-6 md:px-10">
        <span className="font-serif text-2xl font-semibold tracking-tight text-ink lowercase">
          drift.
        </span>

        <ul className="hidden items-center gap-9 text-sm font-medium tracking-wide text-ink/70 md:flex">
          {shopLinks.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                className={
                  link.active
                    ? "text-ink underline decoration-2 underline-offset-8"
                    : "transition-colors hover:text-ink"
                }
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-4">
          <div className="hidden items-center gap-2 rounded-full bg-black/[0.04] px-4 py-2.5 text-sm text-ink/50 shadow-neu-inset sm:flex">
            <span>Search products...</span>
            <Search size={15} className="text-ink/40" />
          </div>
          <button
            aria-label="Cart"
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-ink transition-transform hover:scale-105"
          >
            <ShoppingBag size={20} strokeWidth={1.75} />
            <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-ink text-[10px] font-semibold text-white">
              {cartCount}
            </span>
          </button>
        </div>
      </nav>
    );
  }

  return (
    <nav className="relative flex items-center justify-between px-6 py-6 md:px-10">
      <Link href="/" className="flex items-center gap-2 text-ink">
        <LogoMark />
        <span className="text-sm font-semibold tracking-[0.25em]">CRAFT WORLD</span>
      </Link>

      <ul className="hidden items-center gap-8 text-sm font-medium text-ink/80 lg:flex">
        {heroLinks.map((link) => (
          <li key={link.label} className="relative flex flex-col items-center gap-1.5">
            <a
              href={link.href}
              className={link.active ? "text-ink" : "transition-colors hover:text-ink"}
            >
              {link.label}
            </a>
            {link.active && <span className="h-1 w-1 rounded-full bg-ink" />}
          </li>
        ))}
      </ul>

      <div className="flex items-center gap-2.5 sm:gap-3">
        <div className="flex items-center gap-1 rounded-full bg-white/70 p-1.5 shadow-neu backdrop-blur-md">
          <button
            aria-label="Search"
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink/80 transition-colors hover:bg-black/[0.04]"
          >
            <Search size={17} strokeWidth={1.75} />
          </button>
          <button
            aria-label="Cart"
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-ink/80 transition-colors hover:bg-black/[0.04]"
          >
            <ShoppingBag size={17} strokeWidth={1.75} />
            <span className="absolute right-0.5 top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-ink text-[9px] font-semibold text-white">
              {cartCount}
            </span>
          </button>
          <button
            aria-label="Menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink/80 transition-colors hover:bg-black/[0.04]"
          >
            {mobileOpen ? <X size={17} strokeWidth={1.75} /> : <Menu size={17} strokeWidth={1.75} />}
          </button>
        </div>

        <span className="hidden h-5 w-px bg-black/10 sm:block" aria-hidden="true" />

        <Link
          href="/sign-in"
          onClick={(e) => handleAuthNav(e, "/sign-in", "sign-in")}
          className="hidden items-center gap-1.5 rounded-full border border-ink/80 bg-white px-4 py-2 text-xs font-medium text-ink transition-all duration-200 hover:border-ink hover:bg-black/[0.04] active:scale-95 sm:inline-flex"
        >
          {navigatingTo === "sign-in" ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <User size={14} strokeWidth={1.75} />
          )}
          <span>{navigatingTo === "sign-in" ? "Loading..." : "Sign In"}</span>
        </Link>

        <Link
          href="/sign-up"
          onClick={(e) => handleAuthNav(e, "/sign-up", "sign-up")}
          className="hidden items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-ink/85 hover:shadow-md active:scale-95 sm:inline-flex"
        >
          {navigatingTo === "sign-up" ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <ArrowUpRight size={14} strokeWidth={2} />
          )}
          <span>{navigatingTo === "sign-up" ? "Loading..." : "Sign Up"}</span>
        </Link>
      </div>

      {navigatingTo && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#faf8f5]/85 backdrop-blur-sm transition-opacity duration-300"
          aria-live="polite"
        >
          <div className="flex flex-col items-center gap-3">
            <span className="text-sm font-semibold tracking-[0.28em] text-[#141414]">
              DRIFT
            </span>
            <Loader2 size={20} className="animate-spin text-[#141414]/70" />
          </div>
        </div>
      )}

      {mobileOpen && (
        <div className="absolute left-6 right-6 top-full z-50 mt-2 rounded-2xl border border-black/10 bg-white/95 p-5 shadow-lg backdrop-blur-md lg:hidden">
          <ul className="flex flex-col gap-3 text-sm font-medium text-ink/80">
            {heroLinks.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={link.active ? "block font-semibold text-ink" : "block transition-colors hover:text-ink"}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center gap-2.5 border-t border-black/10 pt-4 sm:hidden">
            <Link
              href="/sign-in"
              onClick={() => setMobileOpen(false)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-ink/80 bg-white px-4 py-2.5 text-xs font-medium text-ink transition-colors hover:bg-black/[0.04]"
            >
              <User size={14} strokeWidth={1.75} />
              <span>Sign In</span>
            </Link>
            <Link
              href="/sign-up"
              onClick={() => setMobileOpen(false)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-ink/85"
            >
              <ArrowUpRight size={14} strokeWidth={2} />
              <span>Sign Up</span>
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
