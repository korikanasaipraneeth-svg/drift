"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, ShoppingBag, GitCompareArrows, Star, Check } from "lucide-react";
import { useStorefront } from "@/context/StorefrontContext";

export default function ProductCard({ product }) {
  const { addToCart, toggleWishlist, wishlistIds, toggleCompare, compareIds } = useStorefront();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const isWishlisted = wishlistIds.includes(product.id);
  const isCompared = compareIds.includes(product.id);
  const imageSrc =
    product.image || (product.images && product.images[0]) || "/images/placeholder-product.png";

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!product.inStock || adding) return;
    setAdding(true);
    try {
      await addToCart(product.id, 1, {
        color: product.colors?.[0] || "Obsidian Black",
        size: product.sizes?.[0] || "M",
      });
      setAdded(true);
      setTimeout(() => setAdded(false), 1500);
    } catch {
      // ignore
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-3xl border border-black/10 bg-white transition-shadow hover:shadow-neu">
      <Link href={`/product/${product.slug}`} className="relative aspect-[4/5] overflow-hidden bg-black/5">
        <img
          src={imageSrc}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {product.discountPercent > 0 && (
            <span className="rounded-full bg-ink px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">
              -{product.discountPercent}%
            </span>
          )}
          {!product.inStock && (
            <span className="rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">
              Out of Stock
            </span>
          )}
        </div>

        <div className="absolute right-3 top-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              toggleWishlist(product.id);
            }}
            aria-label="Toggle wishlist"
            className={`rounded-full p-2 shadow-sm transition-colors ${
              isWishlisted ? "bg-ink text-white" : "bg-white/90 text-ink hover:bg-white"
            }`}
          >
            <Heart size={15} fill={isWishlisted ? "currentColor" : "none"} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              toggleCompare(product.id);
            }}
            aria-label="Compare product"
            className={`rounded-full p-2 shadow-sm transition-colors ${
              isCompared ? "bg-ink text-white" : "bg-white/90 text-ink hover:bg-white"
            }`}
          >
            <GitCompareArrows size={15} />
          </button>
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="mb-1 flex items-center justify-between text-xs text-ink/50">
            <span>{product.category || "Collection"}</span>
            <span className="flex items-center gap-1 text-ink/70">
              <Star size={12} fill="currentColor" /> {product.rating || 4.8}
            </span>
          </div>
          <Link href={`/product/${product.slug}`} className="line-clamp-1 font-medium text-ink hover:underline">
            {product.name}
          </Link>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-semibold text-ink">
              ${Number(product.effectivePrice ?? product.regularPrice).toFixed(2)}
            </span>
            {product.discountPercent > 0 && (
              <span className="text-xs text-ink/40 line-through">
                ${Number(product.regularPrice).toFixed(2)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!product.inStock || adding}
            onClick={handleAdd}
            className="flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {added ? <Check size={14} /> : <ShoppingBag size={14} />}
            <span>{added ? "Added" : "Add"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
