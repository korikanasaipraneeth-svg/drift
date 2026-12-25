"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Trash2, ShoppingBag } from "lucide-react";
import StorefrontShell from "@/components/storefront/StorefrontShell";
import { useStorefront } from "@/context/StorefrontContext";

export default function WishlistPage() {
  const { user, authLoaded, toggleWishlist, addToCart } = useStorefront();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadWishlist = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/customer/portal", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setItems(data.wishlist || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoaded && user) loadWishlist();
    else if (authLoaded) setLoading(false);
  }, [authLoaded, user]);

  const moveToCart = async (productId) => {
    await addToCart(productId, 1);
    await toggleWishlist(productId);
    setItems((prev) => prev.filter((p) => p.id !== productId));
  };

  return (
    <StorefrontShell>
      <div className="mx-auto max-w-6xl px-4 py-10 md:px-8">
        <h1 className="mb-6 font-serif text-3xl font-semibold text-ink">My Wishlist</h1>

        {!user && authLoaded ? (
          <div className="rounded-3xl border border-black/10 bg-white p-12 text-center">
            <p className="text-sm text-ink/60">Sign in to view and save items to your wishlist.</p>
            <Link href="/sign-in?next=/wishlist" className="mt-4 inline-block rounded-full bg-ink px-6 py-2.5 text-xs font-medium text-white">
              Sign In
            </Link>
          </div>
        ) : loading ? (
          <div className="p-12 text-center text-sm text-ink/60">Loading wishlist...</div>
        ) : items.length === 0 ? (
          <div className="rounded-3xl border border-black/10 bg-white p-12 text-center">
            <p className="text-sm text-ink/60">Your wishlist is empty.</p>
            <Link href="/shop" className="mt-4 inline-block rounded-full bg-ink px-6 py-2.5 text-xs font-medium text-white">
              Explore Products
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((p) => (
              <div key={p.id} className="flex flex-col justify-between rounded-3xl border border-black/10 bg-white p-4">
                <div>
                  <img
                    src={p.image || (p.images && p.images[0]) || "/images/placeholder-product.png"}
                    alt={p.name}
                    className="aspect-[4/3] w-full rounded-2xl object-cover"
                  />
                  <h2 className="mt-3 font-medium text-ink">{p.name}</h2>
                  <p className="mt-1 text-sm font-semibold">${Number(p.salePrice || p.regularPrice).toFixed(2)}</p>
                </div>
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => moveToCart(p.id)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-medium text-white"
                  >
                    <ShoppingBag size={14} /> Move to Cart
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await toggleWishlist(p.id);
                      setItems((prev) => prev.filter((i) => i.id !== p.id));
                    }}
                    className="rounded-full border border-black/15 p-2 text-ink/70 hover:text-red-600"
                    aria-label="Remove"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </StorefrontShell>
  );
}
