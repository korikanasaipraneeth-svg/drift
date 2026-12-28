import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { ensureSeeded } from "@backend/lib/seed";

function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function enrichProduct(p, reviewsByProductId) {
  const reviews = reviewsByProductId.get(p.id) || [];
  const avgRating =
    reviews.length > 0
      ? Number((reviews.reduce((sum, r) => sum + (r.rating || 5), 0) / reviews.length).toFixed(1))
      : p.rating || 4.8;
  const effectivePrice = p.salePrice && p.salePrice < p.regularPrice ? p.salePrice : p.regularPrice;
  const availableQty = Math.max(0, (p.stockQty || 0) - (p.reservedQty || 0));
  return {
    ...p,
    slug: p.slug || slugify(p.name),
    effectivePrice,
    discountPercent:
      p.salePrice && p.salePrice < p.regularPrice
        ? Math.round(((p.regularPrice - p.salePrice) / p.regularPrice) * 100)
        : 0,
    availableQty,
    inStock: availableQty > 0,
    rating: avgRating,
    reviewCount: reviews.length,
    colors: p.colors || ["Obsidian Black", "Ivory", "Crimson Red"],
    sizes: p.sizes || ["XS", "S", "M", "L", "XL"],
    materials: p.materials || ["Organic Cotton", "Heavyweight Fleece"],
  };
}

export const GET = withApiHandler(async (request) => {
  const db = ensureSeeded();
  const { searchParams } = new URL(request.url);

  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const category = (searchParams.get("category") || "").trim().toLowerCase();
  const brand = (searchParams.get("brand") || "").trim().toLowerCase();
  const minPrice = searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) : null;
  const maxPrice = searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : null;
  const rating = searchParams.get("rating") ? Number(searchParams.get("rating")) : null;
  const inStock = searchParams.get("inStock") === "true";
  const color = (searchParams.get("color") || "").trim().toLowerCase();
  const size = (searchParams.get("size") || "").trim().toLowerCase();
  const material = (searchParams.get("material") || "").trim().toLowerCase();
  const sort = searchParams.get("sort") || "featured";
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(48, Math.max(1, Number(searchParams.get("limit") || 12)));

  const reviewsByProductId = new Map();
  for (const r of db.reviews || []) {
    if (!reviewsByProductId.has(r.productId)) reviewsByProductId.set(r.productId, []);
    reviewsByProductId.get(r.productId).push(r);
  }

  let items = (db.products || [])
    .filter((p) => p.published !== false)
    .map((p) => enrichProduct(p, reviewsByProductId));

  // Facets from all published products
  const categories = (db.categories || []).filter((c) => c.status !== "inactive");
  const brands = Array.from(new Set(items.map((p) => p.brand).filter(Boolean))).map((b) => ({
    name: b,
    slug: slugify(b),
  }));
  const colors = Array.from(new Set(items.flatMap((p) => p.colors || [])));
  const sizes = Array.from(new Set(items.flatMap((p) => p.sizes || [])));
  const materials = Array.from(new Set(items.flatMap((p) => p.materials || [])));

  if (q) {
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.sku && p.sku.toLowerCase().includes(q)) ||
        (p.brand && p.brand.toLowerCase().includes(q)) ||
        (p.category && p.category.toLowerCase().includes(q)) ||
        (p.description && p.description.toLowerCase().includes(q))
    );
  }

  if (category) {
    const matchedCat = categories.find(
      (c) => c.slug.toLowerCase() === category || c.name.toLowerCase() === category
    );
    const childIds = matchedCat
      ? categories.filter((c) => c.parentId === matchedCat.id).map((c) => c.id)
      : [];
    items = items.filter(
      (p) =>
        (p.category && slugify(p.category) === category) ||
        (matchedCat && (p.categoryId === matchedCat.id || childIds.includes(p.categoryId)))
    );
  }

  if (brand) {
    items = items.filter((p) => p.brand && slugify(p.brand) === brand);
  }

  if (minPrice !== null && !Number.isNaN(minPrice)) {
    items = items.filter((p) => p.effectivePrice >= minPrice);
  }

  if (maxPrice !== null && !Number.isNaN(maxPrice)) {
    items = items.filter((p) => p.effectivePrice <= maxPrice);
  }

  if (rating !== null && !Number.isNaN(rating)) {
    items = items.filter((p) => p.rating >= rating);
  }

  if (inStock) {
    items = items.filter((p) => p.inStock);
  }

  if (color) {
    items = items.filter((p) => (p.colors || []).some((c) => c.toLowerCase() === color));
  }

  if (size) {
    items = items.filter((p) => (p.sizes || []).some((s) => s.toLowerCase() === size));
  }

  if (material) {
    items = items.filter((p) => (p.materials || []).some((m) => m.toLowerCase() === material));
  }

  switch (sort) {
    case "price_asc":
      items.sort((a, b) => a.effectivePrice - b.effectivePrice);
      break;
    case "price_desc":
      items.sort((a, b) => b.effectivePrice - a.effectivePrice);
      break;
    case "rating":
      items.sort((a, b) => b.rating - a.rating);
      break;
    case "newest":
      items.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      break;
    case "popularity":
      items.sort((a, b) => (b.reservedQty || 0) + b.reviewCount - ((a.reservedQty || 0) + a.reviewCount));
      break;
    case "featured":
    default:
      items.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
      break;
  }

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const paginated = items.slice((page - 1) * limit, page * limit);

  return NextResponse.json({
    products: paginated,
    pagination: { page, limit, total, totalPages },
    facets: { categories, brands, colors, sizes, materials },
  });
});
