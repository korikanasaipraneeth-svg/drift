import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { getSessionUser } from "@backend/lib/auth";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";
import { resolveEffectivePrice } from "@backend/services/pricing.service";
import { ensureDiscoveryCollections } from "@backend/services/discovery.service";

const CART_COOKIE = "cw_cart_id";

function getOwnerKey(user) {
  if (user) return `user:${user.id}`;
  const guestId = cookies().get(CART_COOKIE)?.value;
  return guestId ? `guest:${guestId}` : null;
}

export const GET = withApiHandler(async () => {
  const user = getSessionUser();
  const db = ensureDiscoveryCollections(ensureSeeded());
  const key = getOwnerKey(user);
  const rawItems = (key && db.savedForLater[key]) || [];

  const items = rawItems.map((item) => {
    const product = (db.products || []).find((p) => p.id === item.productId && p.published !== false);
    if (!product) {
      return { ...item, available: false, inStock: false, effectivePrice: item.unitPrice || 0 };
    }
    const availableQty = Math.max(0, (product.stockQty || 0) - (product.reservedQty || 0));
    const pricing = resolveEffectivePrice({ product, quantity: item.quantity || 1, user, db });
    return {
      ...item,
      name: product.name,
      slug: product.slug,
      image: product.images?.[0] || product.image || item.image || "",
      available: true,
      availableQty,
      inStock: availableQty > 0,
      effectivePrice: pricing.unitPrice,
    };
  });

  return NextResponse.json({ items });
});

export const POST = withApiHandler(async (request) => {
  const user = getSessionUser();
  const db = ensureDiscoveryCollections(ensureSeeded());
  if (!db.carts) db.carts = {};

  let guestId = cookies().get(CART_COOKIE)?.value;
  if (!user && !guestId) {
    guestId = `cart-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
  const key = user ? `user:${user.id}` : `guest:${guestId}`;
  if (!db.carts[key]) db.carts[key] = { items: [] };
  if (!Array.isArray(db.savedForLater[key])) db.savedForLater[key] = [];

  const { action, itemId, productId, variant = {}, quantity = 1 } = await request.json();

  if (action === "save_from_cart") {
    const cart = db.carts[key];
    const idx = cart.items.findIndex((i) => i.id === itemId || i.productId === productId);
    if (idx === -1) {
      throw new AppError("Cart item not found", 404, "CART_ITEM_NOT_FOUND");
    }
    const [removed] = cart.items.splice(idx, 1);
    const exists = db.savedForLater[key].find(
      (s) => s.productId === removed.productId && JSON.stringify(s.variant || {}) === JSON.stringify(removed.variant || {})
    );
    if (!exists) {
      db.savedForLater[key].unshift({
        id: `sfl-${Date.now()}`,
        productId: removed.productId,
        name: removed.name,
        slug: removed.slug,
        image: removed.image,
        variant: removed.variant || {},
        quantity: removed.quantity || 1,
        unitPrice: removed.unitPrice,
        savedAt: new Date().toISOString(),
      });
    }
    writeDb(db);
    return NextResponse.json({ savedItems: db.savedForLater[key], cartItems: cart.items });
  }

  if (action === "move_to_cart") {
    const sflIdx = db.savedForLater[key].findIndex(
      (s) => s.id === itemId || s.productId === productId
    );
    if (sflIdx === -1) {
      throw new AppError("Saved item not found", 404, "SAVED_ITEM_NOT_FOUND");
    }
    const saved = db.savedForLater[key][sflIdx];
    const product = (db.products || []).find(
      (p) => p.id === saved.productId && p.published !== false && p.status !== "discontinued"
    );
    if (!product) {
      throw new AppError("Product is no longer available", 400, "PRODUCT_UNAVAILABLE");
    }
    const available = Math.max(0, (product.stockQty || 0) - (product.reservedQty || 0));
    if (available <= 0) {
      throw new AppError("Product is currently out of stock", 400, "OUT_OF_STOCK");
    }

    const qty = Math.min(available, Math.max(1, Number(quantity || saved.quantity || 1)));
    const pricing = resolveEffectivePrice({ product, quantity: qty, user, db });
    const cart = db.carts[key];
    const existingCart = cart.items.find(
      (ci) => ci.productId === product.id && JSON.stringify(ci.variant || {}) === JSON.stringify(saved.variant || variant || {})
    );

    if (existingCart) {
      existingCart.quantity = Math.min(available, existingCart.quantity + qty);
      existingCart.unitPrice = pricing.unitPrice;
    } else {
      cart.items.push({
        id: `ci-${Date.now()}`,
        productId: product.id,
        name: product.name,
        slug: product.slug,
        image: product.images?.[0] || product.image || "",
        variant: saved.variant || variant || {},
        quantity: qty,
        unitPrice: pricing.unitPrice,
      });
    }

    db.savedForLater[key].splice(sflIdx, 1);
    writeDb(db);
    return NextResponse.json({ savedItems: db.savedForLater[key], cartItems: cart.items });
  }

  throw new AppError("Unsupported action", 400, "INVALID_ACTION");
});

export const DELETE = withApiHandler(async (request) => {
  const user = getSessionUser();
  const db = ensureDiscoveryCollections(ensureSeeded());
  const key = getOwnerKey(user);
  if (!key || !Array.isArray(db.savedForLater[key])) {
    return NextResponse.json({ savedItems: [] });
  }

  const { searchParams } = new URL(request.url);
  const itemId = searchParams.get("itemId");
  const productId = searchParams.get("productId");

  db.savedForLater[key] = db.savedForLater[key].filter(
    (s) => s.id !== itemId && s.productId !== productId
  );
  writeDb(db);
  return NextResponse.json({ savedItems: db.savedForLater[key] });
});
