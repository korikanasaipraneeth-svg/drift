"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Menu,
  X,
  ChevronDown,
  GitCompareArrows,
  LogOut,
} from "lucide-react";
import { useStorefront } from "@/context/StorefrontContext";

const CATEGORIES = [
  { name: "All Products", slug: "" },
  { name: "Women's", slug: "womens" },
  { name: "Men's", slug: "mens" },
  { name: "Sweatshirts", slug: "sweatshirts" },
  { name: "Trousers", slug: "trousers" },
  { name: "Outerwear", slug: "outerwear" },
];

export default function StorefrontHeader() {
  const router = useRouter();
  const { user, cart, wishlistIds, compareIds, refreshAuth } = useStorefront();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState({ products: [], categories: [], brands: [] });
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (query.trim().length < 2) {
        setSuggestions({ products: [], categories: [], brands: [] });
        return;
      }
      try {
        const res = await fetch(`/api/shop/suggestions?q=${encodeURIComponent(query.trim())}`);
        if (res.ok) setSuggestions(await res.json());
      } catch {
        // ignore
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setShowSuggestions(false);
    const trimmed = query.trim();
    router.push(trimmed ? `/shop/search?q=${encodeURIComponent(trimmed)}` : "/shop");
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await refreshAuth();
    setAccountOpen(false);
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-black/10 bg-offwhite/95 backdrop-blur-md">
      {/* Announcement Bar */}
      <div className="bg-ink px-4 py-2 text-center text-xs tracking-wide text-offwhite">
        <span>Free standard shipping on orders over $150 · </span>
        <Link href="/shop" className="underline underline-offset-4 hover:text-white/80">
          Shop New Arrivals
        </Link>
        <span className="mx-2 opacity-40">|</span>
        <Link href="/my/support" className="underline underline-offset-4 hover:text-white/80">
          Customer Support
        </Link>
      </div>

      {/* Main Header */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 md:px-8">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-lg p-1.5 text-ink hover:bg-black/5 md:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <Link href="/" className="font-serif text-2xl font-semibold tracking-tight text-ink lowercase">
            drift.
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-ink/80 md:flex">
            <Link href="/shop" className="transition-colors hover:text-ink">
              Shop
            </Link>
            <div className="relative">
              <button
                type="button"
                onClick={() => setCatOpen(!catOpen)}
                className="flex items-center gap-1 transition-colors hover:text-ink"
              >
                Categories <ChevronDown size={14} />
              </button>
              {catOpen && (
                <div
                  onMouseLeave={() => setCatOpen(false)}
                  className="absolute left-0 top-full mt-2 w-56 rounded-2xl border border-black/10 bg-white p-2 shadow-neu"
                >
                  {CATEGORIES.map((c) => (
                    <Link
                      key={c.name}
                      href={c.slug ? `/shop/category/${c.slug}` : "/shop"}
                      onClick={() => setCatOpen(false)}
                      className="block rounded-xl px-3 py-2 text-sm text-ink/80 hover:bg-black/5 hover:text-ink"
                    >
                      {c.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <Link href="/compare" className="transition-colors hover:text-ink">
              Compare ({compareIds.length})
            </Link>
          </nav>
        </div>

        {/* Search Bar */}
        <div ref={searchRef} className="relative hidden flex-1 max-w-md lg:block">
          <form onSubmit={handleSearchSubmit} className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              placeholder="Search products, SKU, brand..."
              className="w-full rounded-full border border-black/10 bg-white py-2 pl-4 pr-10 text-sm text-ink placeholder:text-ink/40 focus:border-ink focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/50 hover:text-ink"
            >
              <Search size={16} />
            </button>
          </form>

          {showSuggestions &&
            (suggestions.products.length > 0 || suggestions.categories.length > 0) && (
              <div
                onMouseLeave={() => setShowSuggestions(false)}
                className="absolute left-0 right-0 top-full mt-2 rounded-2xl border border-black/10 bg-white p-3 shadow-neu-lg"
              >
                {suggestions.categories.length > 0 && (
                  <div className="mb-2 border-b border-black/5 pb-2">
                    <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-ink/40">
                      Categories
                    </p>
                    {suggestions.categories.map((c) => (
                      <Link
                        key={c.id}
                        href={`/shop/category/${c.slug}`}
                        onClick={() => setShowSuggestions(false)}
                        className="block rounded-lg px-2 py-1.5 text-sm hover:bg-black/5"
                      >
                        {c.name}
                      </Link>
                    ))}
                  </div>
                )}
                {suggestions.products.map((p) => (
                  <Link
                    key={p.id}
                    href={`/product/${p.slug}`}
                    onClick={() => setShowSuggestions(false)}
                    className="flex items-center justify-between rounded-lg px-2 py-1.5 text-sm hover:bg-black/5"
                  >
                    <span className="truncate font-medium">{p.name}</span>
                    <span className="ml-2 text-xs text-ink/60">${Number(p.price).toFixed(2)}</span>
                  </Link>
                ))}
              </div>
            )}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/compare"
            aria-label="Compare products"
            className="relative rounded-full p-2 text-ink/80 hover:bg-black/5 hover:text-ink lg:hidden"
          >
            <GitCompareArrows size={19} />
            {compareIds.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-ink text-[10px] font-semibold text-white">
                {compareIds.length}
              </span>
            )}
          </Link>

          <Link
            href="/wishlist"
            aria-label="Wishlist"
            className="relative rounded-full p-2 text-ink/80 hover:bg-black/5 hover:text-ink"
          >
            <Heart size={19} />
            {wishlistIds.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-ink text-[10px] font-semibold text-white">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          <Link
            href="/cart"
            aria-label="Shopping Cart"
            className="relative rounded-full p-2 text-ink/80 hover:bg-black/5 hover:text-ink"
          >
            <ShoppingBag size={19} />
            {(cart?.summary?.itemCount || 0) > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-ink text-[10px] font-semibold text-white">
                {cart.summary.itemCount}
              </span>
            )}
          </Link>

          <div className="relative">
            <button
              type="button"
              onClick={() => setAccountOpen(!accountOpen)}
              className="flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-medium text-ink hover:bg-black/5"
            >
              <User size={15} />
              <span className="hidden sm:inline">{user ? user.name.split(" ")[0] : "Account"}</span>
            </button>

            {accountOpen && (
              <div
                onMouseLeave={() => setAccountOpen(false)}
                className="absolute right-0 top-full mt-2 w-52 rounded-2xl border border-black/10 bg-white p-2 shadow-neu-lg"
              >
                {user ? (
                  <>
                    <div className="border-b border-black/5 px-3 py-2">
                      <p className="truncate text-xs font-semibold text-ink">{user.name}</p>
                      <p className="truncate text-[11px] text-ink/50">{user.email}</p>
                    </div>
                    <Link href="/my/account" onClick={() => setAccountOpen(false)} className="block rounded-xl px-3 py-2 text-sm hover:bg-black/5">
                      My Account
                    </Link>
                    <Link href="/my/orders" onClick={() => setAccountOpen(false)} className="block rounded-xl px-3 py-2 text-sm hover:bg-black/5">
                      My Orders
                    </Link>
                    <Link href="/my/invoices" onClick={() => setAccountOpen(false)} className="block rounded-xl px-3 py-2 text-sm hover:bg-black/5">
                      My Invoices
                    </Link>
                    <Link href="/my/addresses" onClick={() => setAccountOpen(false)} className="block rounded-xl px-3 py-2 text-sm hover:bg-black/5">
                      My Addresses
                    </Link>
                    <Link href="/wishlist" onClick={() => setAccountOpen(false)} className="block rounded-xl px-3 py-2 text-sm hover:bg-black/5">
                      My Wishlist
                    </Link>
                    <Link href="/my/profile" onClick={() => setAccountOpen(false)} className="block rounded-xl px-3 py-2 text-sm hover:bg-black/5">
                      My Profile
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                    >
                      <LogOut size={14} /> Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link href="/sign-in" onClick={() => setAccountOpen(false)} className="block rounded-xl px-3 py-2 text-sm font-medium hover:bg-black/5">
                      Sign In
                    </Link>
                    <Link href="/sign-up" onClick={() => setAccountOpen(false)} className="block rounded-xl px-3 py-2 text-sm hover:bg-black/5">
                      Create Account
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-black/10 bg-white px-4 py-4 md:hidden">
          <form onSubmit={handleSearchSubmit} className="mb-4 flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products..."
              className="flex-1 rounded-full border border-black/10 px-4 py-2 text-sm"
            />
            <button type="submit" className="rounded-full bg-ink px-4 py-2 text-xs font-medium text-white">
              Search
            </button>
          </form>
          <div className="space-y-1">
            {CATEGORIES.map((c) => (
              <Link
                key={c.name}
                href={c.slug ? `/shop/category/${c.slug}` : "/shop"}
                onClick={() => setMobileOpen(false)}
                className="block rounded-xl px-3 py-2 text-sm font-medium text-ink/80 hover:bg-black/5"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
