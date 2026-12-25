import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { ensureSeeded } from "@backend/lib/seed";

function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export const GET = withApiHandler(async (_request, { params }) => {
  const db = ensureSeeded();
  const slug = decodeURIComponent(params.slug || "").toLowerCase();

  const product = (db.products || []).find(
    (p) =>
      p.published !== false &&
      ((p.slug && p.slug.toLowerCase() === slug) ||
        slugify(p.name) === slug ||
        p.id.toLowerCase() === slug)
  );

  if (!product) {
    throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
  }

  const reviews = (db.reviews || []).filter((r) => r.productId === product.id);
  const avgRating =
    reviews.length > 0
      ? Number((reviews.reduce((sum, r) => sum + (r.rating || 5), 0) / reviews.length).toFixed(1))
      : product.rating || 4.8;

  const availableQty = Math.max(0, (product.stockQty || 0) - (product.reservedQty || 0));
  const effectivePrice =
    product.salePrice && product.salePrice < product.regularPrice
      ? product.salePrice
      : product.regularPrice;

  const related = (db.products || [])
    .filter((p) => p.published !== false && p.id !== product.id && p.categoryId === product.categoryId)
    .slice(0, 4)
    .map((p) => ({
      ...p,
      slug: p.slug || slugify(p.name),
      effectivePrice: p.salePrice && p.salePrice < p.regularPrice ? p.salePrice : p.regularPrice,
    }));

  const accessories = (db.products || [])
    .filter((p) => p.published !== false && p.id !== product.id && p.categoryId !== product.categoryId)
    .slice(0, 3)
    .map((p) => ({
      ...p,
      slug: p.slug || slugify(p.name),
      effectivePrice: p.salePrice && p.salePrice < p.regularPrice ? p.salePrice : p.regularPrice,
    }));

  return NextResponse.json({
    product: {
      ...product,
      slug: product.slug || slugify(product.name),
      effectivePrice,
      availableQty,
      inStock: availableQty > 0,
      rating: avgRating,
      reviewCount: reviews.length,
      colors: product.colors || ["Obsidian Black", "Ivory", "Crimson Red"],
      sizes: product.sizes || ["XS", "S", "M", "L", "XL"],
      materials: product.materials || ["Organic Cotton", "Heavyweight Fleece"],
      images: product.images || (product.image ? [product.image] : ["/images/placeholder-product.png"]),
    },
    reviews,
    related,
    accessories,
  });
});
