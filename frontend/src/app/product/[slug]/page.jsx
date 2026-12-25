"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Star, Heart, GitCompareArrows, ShoppingBag, Check, Truck, RotateCcw, ShieldCheck } from "lucide-react";
import StorefrontShell from "@/components/storefront/StorefrontShell";
import ProductCard from "@/components/storefront/ProductCard";
import { useStorefront } from "@/context/StorefrontContext";

export default function ProductDetailPage({ params }) {
  const router = useRouter();
  const { addToCart, toggleWishlist, wishlistIds, toggleCompare, compareIds } = useStorefront();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState("description");
  const [adding, setAdding] = useState(false);
  const [addedMsg, setAddedMsg] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/shop/products/${encodeURIComponent(params.slug)}`, { cache: "no-store" });
        if (res.ok && active) {
          const json = await res.json();
          setData(json);
          setSelectedColor(json.product.colors?.[0] || "Obsidian Black");
          setSelectedSize(json.product.sizes?.[0] || "M");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [params.slug]);

  if (loading) {
    return (
      <StorefrontShell>
        <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-ink/60">Loading product...</div>
      </StorefrontShell>
    );
  }

  if (!data?.product) {
    return (
      <StorefrontShell>
        <div className="mx-auto max-w-3xl px-4 py-20 text-center">
          <h1 className="font-serif text-3xl text-ink">Product not found</h1>
          <Link href="/shop" className="mt-6 inline-block rounded-full bg-ink px-6 py-3 text-xs font-medium text-white">
            Back to Shop
          </Link>
        </div>
      </StorefrontShell>
    );
  }

  const { product, reviews = [], related = [] } = data;
  const isWishlisted = wishlistIds.includes(product.id);
  const isCompared = compareIds.includes(product.id);

  const handleAddToCart = async (buyNow = false) => {
    if (!product.inStock || adding) return;
    setAdding(true);
    try {
      await addToCart(product.id, quantity, { color: selectedColor, size: selectedSize });
      if (buyNow) {
        router.push("/checkout");
      } else {
        setAddedMsg("Added to cart");
        setTimeout(() => setAddedMsg(""), 2000);
      }
    } finally {
      setAdding(false);
    }
  };

  return (
    <StorefrontShell>
      <div className="mx-auto max-w-7xl px-4 py-10 md:px-8">
        {/* Breadcrumb */}
        <nav className="mb-6 flex items-center gap-2 text-xs text-ink/50">
          <Link href="/" className="hover:text-ink">Home</Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-ink">Shop</Link>
          <span>/</span>
          <span className="text-ink">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          {/* Gallery */}
          <div className="space-y-4">
            <div className="aspect-[4/5] overflow-hidden rounded-3xl border border-black/10 bg-white">
              <img
                src={product.images?.[activeImg] || product.image || "/images/placeholder-product.png"}
                alt={product.name}
                className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
              />
            </div>
            {product.images?.length > 1 && (
              <div className="flex gap-3 overflow-x-auto">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImg(idx)}
                    className={`h-20 w-20 shrink-0 overflow-hidden rounded-2xl border ${
                      activeImg === idx ? "border-ink" : "border-black/10 opacity-70"
                    }`}
                  >
                    <img src={img} alt={`${product.name} ${idx + 1}`} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between text-xs uppercase tracking-widest text-ink/50">
                <span>{product.brand || "DRIFT"} · {product.category}</span>
                <span>SKU: {product.sku}</span>
              </div>
              <h1 className="mt-2 font-serif text-3xl font-semibold text-ink md:text-4xl">{product.name}</h1>

              <div className="mt-3 flex items-center gap-4">
                <div className="flex items-center gap-1 text-sm font-medium text-ink">
                  <Star size={15} fill="currentColor" />
                  <span>{product.rating}</span>
                  <span className="text-ink/50">({product.reviewCount} reviews)</span>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  product.inStock ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
                }`}>
                  {product.inStock ? `In Stock (${product.availableQty} available)` : "Out of Stock"}
                </span>
              </div>
            </div>

            <div className="flex items-baseline gap-3 border-y border-black/10 py-4">
              <span className="text-3xl font-semibold text-ink">${Number(product.effectivePrice).toFixed(2)}</span>
              {product.salePrice && product.salePrice < product.regularPrice && (
                <span className="text-lg text-ink/40 line-through">${Number(product.regularPrice).toFixed(2)}</span>
              )}
              <span className="text-xs text-ink/50">Taxes calculated at checkout</span>
            </div>

            {/* Color */}
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink/60">
                Color: <span className="text-ink">{selectedColor}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {(product.colors || []).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={`rounded-full border px-4 py-1.5 text-xs font-medium ${
                      selectedColor === c ? "border-ink bg-ink text-white" : "border-black/15 bg-white text-ink"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Size */}
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink/60">
                Size: <span className="text-ink">{selectedSize}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {(product.sizes || []).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSize(s)}
                    className={`min-w-[44px] rounded-xl border px-3 py-2 text-xs font-medium ${
                      selectedSize === s ? "border-ink bg-ink text-white" : "border-black/15 bg-white text-ink"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity & Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <div className="flex items-center rounded-full border border-black/15 bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-4 py-2.5 text-sm font-medium"
                >
                  -
                </button>
                <span className="w-8 text-center text-sm font-medium">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.availableQty || 1, q + 1))}
                  className="px-4 py-2.5 text-sm font-medium"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                disabled={!product.inStock || adding}
                onClick={() => handleAddToCart(false)}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40"
              >
                {addedMsg ? <Check size={16} /> : <ShoppingBag size={16} />}
                <span>{addedMsg || (product.inStock ? "Add to Cart" : "Out of Stock")}</span>
              </button>

              <button
                type="button"
                disabled={!product.inStock || adding}
                onClick={() => handleAddToCart(true)}
                className="rounded-full border border-ink bg-white px-6 py-3 text-sm font-medium text-ink hover:bg-black/5 disabled:opacity-40"
              >
                Buy Now
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Add to wishlist"
                className={`rounded-full border p-3 ${
                  isWishlisted ? "border-ink bg-ink text-white" : "border-black/15 bg-white text-ink"
                }`}
              >
                <Heart size={18} fill={isWishlisted ? "currentColor" : "none"} />
              </button>

              <button
                type="button"
                onClick={() => toggleCompare(product.id)}
                aria-label="Compare"
                className={`rounded-full border p-3 ${
                  isCompared ? "border-ink bg-ink text-white" : "border-black/15 bg-white text-ink"
                }`}
              >
                <GitCompareArrows size={18} />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 rounded-2xl border border-black/10 bg-white p-4 text-xs text-ink/70">
              <div className="flex items-center gap-2"><Truck size={16} /> Free shipping $150+</div>
              <div className="flex items-center gap-2"><RotateCcw size={16} /> 30-day returns</div>
              <div className="flex items-center gap-2"><ShieldCheck size={16} /> Secure checkout</div>
            </div>
          </div>
        </div>

        {/* Details Tabs */}
        <div className="mt-14 rounded-3xl border border-black/10 bg-white p-6 md:p-8">
          <div className="flex gap-6 border-b border-black/10 pb-3 text-sm font-medium">
            {["description", "specifications", "reviews"].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`capitalize ${
                  activeTab === tab ? "text-ink underline decoration-2 underline-offset-8" : "text-ink/50"
                }`}
              >
                {tab} {tab === "reviews" ? `(${reviews.length})` : ""}
              </button>
            ))}
          </div>

          <div className="pt-6 text-sm leading-relaxed text-ink/80">
            {activeTab === "description" && (
              <p>{product.description || "Crafted with architectural precision and heavyweight organic fabrics for everyday durability."}</p>
            )}
            {activeTab === "specifications" && (
              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div><dt className="text-xs text-ink/50">SKU</dt><dd className="font-medium">{product.sku}</dd></div>
                <div><dt className="text-xs text-ink/50">Brand</dt><dd className="font-medium">{product.brand || "DRIFT"}</dd></div>
                <div><dt className="text-xs text-ink/50">Materials</dt><dd className="font-medium">{(product.materials || []).join(", ")}</dd></div>
                <div><dt className="text-xs text-ink/50">Weight</dt><dd className="font-medium">{product.weight || 0.5} kg</dd></div>
              </dl>
            )}
            {activeTab === "reviews" && (
              <div className="space-y-4">
                {reviews.length === 0 ? (
                  <p className="text-ink/50">No customer reviews yet.</p>
                ) : (
                  reviews.map((r) => (
                    <div key={r.id} className="border-b border-black/5 pb-4 last:border-0">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-ink">{r.customerName}</span>
                        <span className="flex items-center gap-1 text-xs"><Star size={12} fill="currentColor" /> {r.rating}/5</span>
                      </div>
                      <p className="mt-1 text-ink/70">{r.comment}</p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Related */}
        {related.length > 0 && (
          <section className="mt-14">
            <h2 className="mb-6 font-serif text-2xl font-semibold text-ink">Related Products</h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </StorefrontShell>
  );
}
