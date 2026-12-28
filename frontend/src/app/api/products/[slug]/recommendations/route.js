import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { getSessionUser } from "@backend/lib/auth";
import { ensureSeeded } from "@backend/lib/seed";
import {
  ensureDiscoveryCollections,
  getCrossSellProducts,
  getUpsellProducts,
} from "@backend/services/discovery.service";

export const GET = withApiHandler(async (request, { params }) => {
  const user = getSessionUser();
  const db = ensureDiscoveryCollections(ensureSeeded());
  const { searchParams } = new URL(request.url);
  const storeCode = searchParams.get("store") || "default";

  const product = (db.products || []).find(
    (p) => (p.slug === params.slug || p.id === params.slug) && p.published !== false
  );
  if (!product) {
    throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
  }

  const crossSell = getCrossSellProducts(db, product, { limit: 4, user, storeCode });
  const upsell = getUpsellProducts(db, product, { limit: 3, user, storeCode });

  return NextResponse.json({
    productId: product.id,
    crossSell,
    upsell,
  });
});
