import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { ensureSeeded } from "@backend/lib/seed";

function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export const GET = withApiHandler(async (request) => {
  const db = ensureSeeded();
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();

  if (!q) {
    return NextResponse.json({ products: [], categories: [], brands: [] });
  }

  const products = (db.products || [])
    .filter(
      (p) =>
        p.published !== false &&
        (p.name.toLowerCase().includes(q) ||
          (p.sku && p.sku.toLowerCase().includes(q)) ||
          (p.brand && p.brand.toLowerCase().includes(q)))
    )
    .slice(0, 5)
    .map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug || slugify(p.name),
      price: p.salePrice && p.salePrice < p.regularPrice ? p.salePrice : p.regularPrice,
      image: p.image || (p.images && p.images[0]) || null,
      category: p.category,
    }));

  const categories = (db.categories || [])
    .filter((c) => c.name.toLowerCase().includes(q))
    .slice(0, 4)
    .map((c) => ({ id: c.id, name: c.name, slug: c.slug }));

  const brands = Array.from(
    new Set((db.products || []).map((p) => p.brand).filter((b) => b && b.toLowerCase().includes(q)))
  )
    .slice(0, 3)
    .map((b) => ({ name: b, slug: slugify(b) }));

  return NextResponse.json({ products, categories, brands });
});
