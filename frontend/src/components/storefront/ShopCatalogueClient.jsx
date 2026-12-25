"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import ProductCard from "./ProductCard";

export default function ShopCatalogueClient({ initialCategory = "", initialBrand = "", title = "Shop All Products" }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [products, setProducts] = useState([]);
  const [facets, setFacets] = useState({ categories: [], brands: [], colors: [], sizes: [], materials: [] });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const q = searchParams.get("q") || "";
  const category = initialCategory || searchParams.get("category") || "";
  const brand = initialBrand || searchParams.get("brand") || "";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const color = searchParams.get("color") || "";
  const size = searchParams.get("size") || "";
  const inStock = searchParams.get("inStock") === "true";
  const sort = searchParams.get("sort") || "featured";
  const page = Number(searchParams.get("page") || 1);

  const updateParam = (key, value) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, String(value));
    else params.delete(key);
    if (key !== "page") params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  };

  const clearFilters = () => {
    router.push(pathname);
  };

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (category) params.set("category", category);
      if (brand) params.set("brand", brand);
      if (minPrice) params.set("minPrice", minPrice);
      if (maxPrice) params.set("maxPrice", maxPrice);
      if (color) params.set("color", color);
      if (size) params.set("size", size);
      if (inStock) params.set("inStock", "true");
      if (sort) params.set("sort", sort);
      params.set("page", String(page));

      const res = await fetch(`/api/shop/products?${params.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || []);
        setFacets(data.facets || { categories: [], brands: [], colors: [], sizes: [], materials: [] });
        setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
      }
    } finally {
      setLoading(false);
    }
  }, [q, category, brand, minPrice, maxPrice, color, size, inStock, sort, page]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const FilterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">Filters</h2>
        <button type="button" onClick={clearFilters} className="text-xs text-ink/60 underline hover:text-ink">
          Reset
        </button>
      </div>

      {!initialCategory && facets.categories.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink/50">Category</h3>
          <div className="space-y-1.5">
            {facets.categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => updateParam("category", category === c.slug ? "" : c.slug)}
                className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-sm ${
                  category === c.slug ? "bg-ink font-medium text-white" : "text-ink/80 hover:bg-black/5"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {!initialBrand && facets.brands.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink/50">Brand</h3>
          <div className="space-y-1.5">
            {facets.brands.map((b) => (
              <button
                key={b.slug}
                type="button"
                onClick={() => updateParam("brand", brand === b.slug ? "" : b.slug)}
                className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-sm ${
                  brand === b.slug ? "bg-ink font-medium text-white" : "text-ink/80 hover:bg-black/5"
                }`}
              >
                {b.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink/50">Price Range</h3>
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => updateParam("minPrice", e.target.value)}
            className="w-full rounded-xl border border-black/10 bg-white px-3 py-1.5 text-sm"
          />
          <span className="text-ink/40">–</span>
          <input
            type="number"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => updateParam("maxPrice", e.target.value)}
            className="w-full rounded-xl border border-black/10 bg-white px-3 py-1.5 text-sm"
          />
        </div>
      </div>

      {facets.sizes.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink/50">Size</h3>
          <div className="flex flex-wrap gap-1.5">
            {facets.sizes.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => updateParam("size", size === s ? "" : s)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                  size === s ? "border-ink bg-ink text-white" : "border-black/10 bg-white text-ink/80"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {facets.colors.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink/50">Color</h3>
          <div className="flex flex-wrap gap-1.5">
            {facets.colors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => updateParam("color", color === c ? "" : c)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                  color === c ? "border-ink bg-ink text-white" : "border-black/10 bg-white text-ink/80"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      )}

      <label className="flex items-center gap-2 text-sm text-ink/80">
        <input
          type="checkbox"
          checked={inStock}
          onChange={(e) => updateParam("inStock", e.target.checked ? "true" : "")}
          className="rounded border-black/20"
        />
        In Stock Only
      </label>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-black/10 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-ink/50">DRIFT Storefront</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-ink md:text-4xl">{title}</h1>
          {q && <p className="mt-1 text-sm text-ink/60">Search results for &ldquo;{q}&rdquo;</p>}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-medium lg:hidden"
          >
            <SlidersHorizontal size={14} /> Filters
          </button>

          <select
            value={sort}
            onChange={(e) => updateParam("sort", e.target.value)}
            aria-label="Sort products"
            className="rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-medium text-ink focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest</option>
            <option value="popularity">Sort: Popularity</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
        <aside className="hidden rounded-3xl border border-black/10 bg-white p-6 lg:block h-fit">
          {FilterPanel}
        </aside>

        <div className="lg:col-span-3">
          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="aspect-[4/5] animate-pulse rounded-3xl bg-black/5" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-3xl border border-black/10 bg-white p-12 text-center">
              <p className="font-serif text-2xl text-ink">No products found</p>
              <p className="mt-2 text-sm text-ink/60">Try adjusting your filters or search query.</p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 rounded-full bg-ink px-6 py-2.5 text-xs font-medium text-white"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <>
              <p className="mb-4 text-xs text-ink/50">Showing {products.length} of {pagination.total} products</p>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((pNum) => (
                    <button
                      key={pNum}
                      type="button"
                      onClick={() => updateParam("page", pNum)}
                      className={`h-9 w-9 rounded-full text-xs font-medium ${
                        pNum === pagination.page
                          ? "bg-ink text-white"
                          : "border border-black/10 bg-white text-ink hover:bg-black/5"
                      }`}
                    >
                      {pNum}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex bg-black/40 lg:hidden">
          <div className="ml-auto h-full w-80 overflow-y-auto bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-semibold">Filter Products</span>
              <button type="button" onClick={() => setMobileFiltersOpen(false)}>
                <X size={20} />
              </button>
            </div>
            {FilterPanel}
          </div>
        </div>
      )}
    </div>
  );
}
