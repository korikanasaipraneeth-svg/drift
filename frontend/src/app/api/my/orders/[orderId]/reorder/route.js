import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";
import { resolveEffectivePrice } from "@backend/services/pricing.service";
import { ensurePortalCollections } from "@backend/services/portal.service";

export const POST = withApiHandler(async (request, { params }) => {
  const user = requireAuth();
  const db = ensurePortalCollections(ensureSeeded());

  const order = (db.orders || []).find(
    (o) => (o.id === params.orderId || o.reference === params.orderId) && o.customerId === user.id
  );
  if (!order) {
    throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const requestedItems = Array.isArray(body.items) && body.items.length > 0
    ? body.items
    : order.items || [];

  if (requestedItems.length === 0) {
    throw new AppError("No items found to reorder", 400, "NO_ITEMS");
  }

  if (!db.carts) db.carts = {};
  const cartKey = `user:${user.id}`;
  if (!db.carts[cartKey]) {
    db.carts[cartKey] = { items: [] };
  }
  const cart = db.carts[cartKey];

  const added = [];
  const skipped = [];

  for (const reqItem of requestedItems) {
    const qtyRequested = Math.max(1, Math.min(99, parseInt(reqItem.quantity || 1, 10) || 1));
    const product = (db.products || []).find(
      (p) => p.id === reqItem.productId && p.published !== false && p.status !== "discontinued"
    );

    if (!product) {
      skipped.push({
        productId: reqItem.productId,
        name: reqItem.name || "Product",
        reason: "discontinued_or_unavailable",
      });
      continue;
    }

    const available = Math.max(0, (product.stockQty || 0) - (product.reservedQty || 0));
    if (available <= 0) {
      skipped.push({
        productId: product.id,
        name: product.name,
        reason: "out_of_stock",
      });
      continue;
    }

    const pricing = resolveEffectivePrice({
      product,
      quantity: qtyRequested,
      user,
      storeCode: order.storeCode || "default",
      db,
    });

    const variantKey = JSON.stringify(reqItem.variant || {});
    const existing = cart.items.find(
      (ci) => ci.productId === product.id && JSON.stringify(ci.variant || {}) === variantKey
    );

    const targetQty = Math.min(available, (existing ? existing.quantity : 0) + qtyRequested);
    if (existing) {
      existing.quantity = targetQty;
      existing.unitPrice = pricing.unitPrice;
    } else {
      cart.items.push({
        productId: product.id,
        name: product.name,
        sku: product.sku,
        image: product.images?.[0] || product.image || "",
        variant: reqItem.variant || {},
        quantity: targetQty,
        unitPrice: pricing.unitPrice,
      });
    }

    added.push({
      productId: product.id,
      name: product.name,
      quantity: targetQty,
      unitPrice: pricing.unitPrice,
    });
  }

  if (added.length === 0) {
    throw new AppError("None of the selected items are currently available for reorder", 400, "REORDER_UNAVAILABLE");
  }

  cart.updatedAt = new Date().toISOString();
  writeDb(db);

  return NextResponse.json({
    message: `Added ${added.length} item(s) to your cart`,
    added,
    skipped,
    redirectTo: "/cart",
  });
});
