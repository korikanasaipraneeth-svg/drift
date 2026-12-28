import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { getSessionUser } from "@backend/lib/auth";
import { ensureSeeded } from "@backend/lib/seed";
import { resolveEffectivePrice } from "@backend/services/pricing.service";
import { ensurePortalCollections, resolveStore } from "@backend/services/portal.service";

export const POST = withApiHandler(async (request) => {
  const user = getSessionUser();
  const db = ensurePortalCollections(ensureSeeded());
  const body = await request.json();
  const store = resolveStore(db, body.storeCode || "default");
  const items = Array.isArray(body.items) ? body.items : [];

  if (items.length === 0) {
    throw new AppError("Items array is required", 400, "VALIDATION_ERROR");
  }

  const resolved = items.map((item) => {
    const product = (db.products || []).find((p) => p.id === item.productId && p.published !== false);
    if (!product) {
      return { productId: item.productId, available: false };
    }
    const qty = Math.max(1, Math.min(99, parseInt(item.quantity || 1, 10) || 1));
    const pricing = resolveEffectivePrice({
      product,
      quantity: qty,
      user,
      storeCode: store.code,
      db,
    });
    return {
      productId: product.id,
      available: true,
      currency: store.currency,
      ...pricing,
    };
  });

  return NextResponse.json({ storeCode: store.code, currency: store.currency, items: resolved });
});
