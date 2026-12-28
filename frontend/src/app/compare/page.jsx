"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X, Trash2 } from "lucide-react";
import StorefrontShell from "@/components/storefront/StorefrontShell";
import { useStorefront } from "@/context/StorefrontContext";

export default function ComparePage() {
  const { compareIds, toggleCompare, addToCart } = useStorefront();
  const [products, setProducts] = useState([]);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/shop/products?limit=48");
      if (res.ok) {
        const data = await res.json();
        setProducts((data.products || []).filter((p) => compareIds.includes(p.id)));
      }
    })();
  }, [compareIds]);

  const clearAll = () => {
    compareIds.forEach((id) => toggleCompare(id));
  };

  return (
    <StorefrontShell>
      <div className="mx-auto max-w-7xl px-4 py-10 md:px-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="font-serif text-3xl font-semibold text-ink">Compare Products</h1>
          {products.length > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/15 px-4 py-2 text-xs font-medium text-ink hover:bg-black/5"
            >
              <Trash2 size={14} /> Clear All
            </button>
          )}
        </div>
        {products.length === 0 ? (
          <div className="rounded-3xl border border-black/10 bg-white p-12 text-center">
            <p className="text-sm text-ink/60">No products selected for comparison.</p>
            <Link href="/shop" className="mt-4 inline-block rounded-full bg-ink px-6 py-2.5 text-xs font-medium text-white">
              Browse Shop
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-3xl border border-black/10 bg-white p-6">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-black/10">
                  <th className="py-3 text-xs uppercase text-ink/50">Product</th>
                  {products.map((p) => (
                    <th key={p.id} className="py-3 px-4 align-top">
                      <div className="flex items-start justify-between gap-2">
                        <Link href={`/product/${p.slug}`} className="font-semibold hover:underline">
                          <img
                            src={p.images?.[0] || p.image || "/images/placeholder-product.png"}
                            alt={p.name}
                            className="mb-2 h-24 w-20 rounded-xl object-cover"
                          />
                          <span>{p.name}</span>
                        </Link>
                        <button type="button" onClick={() => toggleCompare(p.id)} aria-label="Remove">
                          <X size={15} />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                <tr>
                  <td className="py-3 text-ink/60">Price</td>
                  {products.map((p) => (
                    <td key={p.id} className="py-3 px-4 font-semibold">
                      ${Number(p.effectivePrice).toFixed(2)}
                      {p.discountPercent > 0 && (
                        <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">
                          -{p.discountPercent}%
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 text-ink/60">Brand</td>
                  {products.map((p) => (
                    <td key={p.id} className="py-3 px-4">{p.brand || "DRIFT"}</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 text-ink/60">Availability</td>
                  {products.map((p) => (
                    <td key={p.id} className="py-3 px-4">
                      <span className={p.inStock ? "text-emerald-700" : "text-red-600"}>
                        {p.inStock ? `In Stock (${p.availableQty})` : "Out of Stock"}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 text-ink/60">Sizes</td>
                  {products.map((p) => (
                    <td key={p.id} className="py-3 px-4 text-xs text-ink/70">
                      {(p.sizes || []).join(", ") || "—"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 text-ink/60">Colors</td>
                  {products.map((p) => (
                    <td key={p.id} className="py-3 px-4 text-xs text-ink/70">
                      {(p.colors || []).join(", ") || "—"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 text-ink/60">Materials</td>
                  {products.map((p) => (
                    <td key={p.id} className="py-3 px-4 text-xs text-ink/70">
                      {(p.materials || []).join(", ") || "—"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 text-ink/60">Action</td>
                  {products.map((p) => (
                    <td key={p.id} className="py-3 px-4">
                      <button
                        type="button"
                        disabled={!p.inStock}
                        onClick={() => addToCart(p.id, 1)}
                        className="rounded-full bg-ink px-4 py-1.5 text-xs font-medium text-white disabled:opacity-40"
                      >
                        Add to Cart
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </StorefrontShell>
  );
}
