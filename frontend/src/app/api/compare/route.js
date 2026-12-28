import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { getSessionUser } from "@backend/lib/auth";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";
import { resolveEffectivePrice } from "@backend/services/pricing.service";
import { ensureDiscoveryCollections } from "@backend/services/discovery.service";

const COMPARE_COOKIE = "cw_compare_id";
const MAX_COMPARE = 4;

function getCompareKey(user) {
  if (user) return `user:${user.id}`;
  const guestId = cookies().get(COMPARE_COOKIE)?.value;
  return guestId ? `guest:${guestId}` : null;
}

export const GET = withApiHandler(async () => {
  const user = getSessionUser();
  const db = ensureDiscoveryCollections(ensureSeeded());
  const key = getCompareKey(user);
  const ids = (key && db.compareLists[key]) || [];

  const products = ids
    .map((id) => (db.products || []).find((p) => p.id === id && p.published !== false))
    .filter(Boolean)
    .map((p) => {
      const pricing = resolveEffectivePrice({ product: p, quantity: 1, user, db });
      const availableQty = Math.max(0, (p.stockQty || 0) - (p.reservedQty || 0));
      return {
        ...p,
        effectivePrice: pricing.unitPrice,
        discountPercent:
          p.salePrice && p.salePrice < p.regularPrice
            ? Math.round(((p.regularPrice - p.salePrice) / p.regularPrice) * 100)
            : 0,
        availableQty,
        inStock: availableQty > 0,
        colors: p.colors || ["Obsidian Black", "Ivory"],
        sizes: p.sizes || ["XS", "S", "M", "L", "XL"],
        materials: p.materials || ["Organic Cotton"],
      };
    });

  return NextResponse.json({ products, maxLimit: MAX_COMPARE });
});

export const POST = withApiHandler(async (request) => {
  const user = getSessionUser();
  const db = ensureDiscoveryCollections(ensureSeeded());
  const { productId } = await request.json();

  if (!productId) {
    throw new AppError("productId is required", 400, "VALIDATION_ERROR");
  }

  const product = (db.products || []).find((p) => p.id === productId && p.published !== false);
  if (!product) {
    throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
  }

  let guestId = cookies().get(COMPARE_COOKIE)?.value;
  if (!user && !guestId) {
    guestId = `cmp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
  const key = user ? `user:${user.id}` : `guest:${guestId}`;
  const list = Array.isArray(db.compareLists[key]) ? db.compareLists[key] : [];

  if (list.includes(productId)) {
    return NextResponse.json({ productIds: list, duplicate: true });
  }
  if (list.length >= MAX_COMPARE) {
    throw new AppError(`You can compare up to ${MAX_COMPARE} products at a time`, 400, "COMPARE_LIMIT_REACHED");
  }

  list.push(productId);
  db.compareLists[key] = list;
  writeDb(db);

  const res = NextResponse.json({ productIds: list }, { status: 201 });
  if (!user && guestId) {
    res.cookies.set(COMPARE_COOKIE, guestId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    });
  }
  return res;
});

export const DELETE = withApiHandler(async (request) => {
  const user = getSessionUser();
  const db = ensureDiscoveryCollections(ensureSeeded());
  const key = getCompareKey(user);
  if (!key) return NextResponse.json({ productIds: [] });

  const { searchParams } = new URL(request.url);
  const productId = searchParams.get("productId");

  if (productId) {
    db.compareLists[key] = (db.compareLists[key] || []).filter((id) => id !== productId);
  } else {
    db.compareLists[key] = [];
  }
  writeDb(db);
  return NextResponse.json({ productIds: db.compareLists[key] });
});
