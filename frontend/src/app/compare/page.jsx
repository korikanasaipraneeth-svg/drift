"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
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

  return (
    <StorefrontShell>
      <div className="mx-auto max-w-7xl px-4 py-10 md:px-8">
        <h1 className="mb-6 font-serif text-3xl font-semibold text-ink">Compare Products</h1>
        {products.length === 0 ? (
          <div className="rounded-3xl border border-black/10 bg-white p-12 text-center">
            <p className="text-sm text-ink/60">No products selected for comparison.</p>
            <Link href="/shop" className="mt-4 inline-block rounded-full bg-ink px-6 py-2.5 text-xs font-medium text-white">
              Browse Shop
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-3xl border border-black/10 bg-white p-6">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-black/10">
                  <th className="py-3 text-xs uppercase text-ink/50">Attribute</th>
                  {products.map((p) => (
                    <th key={p.id} className="py-3 px-4">
                      <div className="flex items-center justify-between">
                        <Link href={`/product/${p.slug}`} className="font-semibold hover:underline">{p.name}</Link>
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
                    <td key={p.id} className="py-3 px-4 font-semibold">${Number(p.effectivePrice).toFixed(2)}</td>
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
                    <td key={p.id} className="py-3 px-4">{p.inStock ? "In Stock" : "Out of Stock"}</td>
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
