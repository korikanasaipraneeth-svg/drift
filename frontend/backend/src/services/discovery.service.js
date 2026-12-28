import { resolveEffectivePrice } from "@backend/services/pricing.service";

export function ensureDiscoveryCollections(db) {
  if (!Array.isArray(db.backInStockSubscriptions)) {
    db.backInStockSubscriptions = [];
  }
  if (!Array.isArray(db.productRelations)) {
    db.productRelations = [];
  }
  if (!db.savedForLater || typeof db.savedForLater !== "object") {
    db.savedForLater = {};
  }
  if (!db.compareLists || typeof db.compareLists !== "object") {
    db.compareLists = {};
  }
  return db;
}

export function getCrossSellProducts(db, sourceProduct, { limit = 4, user = null, storeCode = "default" } = {}) {
  if (!sourceProduct) return [];
  const products = (db.products || []).filter(
    (p) =>
      p.id !== sourceProduct.id &&
      p.published !== false &&
      p.status !== "discontinued" &&
      Math.max(0, (p.stockQty || 0) - (p.reservedQty || 0)) > 0
  );

  // Check configured relations first
  const configuredIds = new Set(
    (db.productRelations || [])
      .filter((r) => r.sourceProductId === sourceProduct.id && (r.relationType === "cross_sell" || r.relationType === "accessory"))
      .map((r) => r.targetProductId)
  );

  // Co-occurrence from real orders
  const coOccurrence = new Map();
  for (const order of db.orders || []) {
    const itemIds = new Set((order.items || []).map((i) => i.productId));
    if (itemIds.has(sourceProduct.id)) {
      for (const id of itemIds) {
        if (id !== sourceProduct.id) {
          coOccurrence.set(id, (coOccurrence.get(id) || 0) + 1);
        }
      }
    }
  }

  const scored = products.map((p) => {
    let score = 0;
    let reason = "Complementary piece";
    if (configuredIds.has(p.id)) {
      score += 50;
      reason = "Curated pairing";
    }
    const coCount = coOccurrence.get(p.id) || 0;
    if (coCount > 0) {
      score += coCount * 15;
      reason = "Frequently bought together";
    }
    if (p.categoryId && p.categoryId !== sourceProduct.categoryId) {
      score += 10; // Complementary category
    }
    if (p.brand && sourceProduct.brand && p.brand === sourceProduct.brand) {
      score += 8;
    }
    const pricing = resolveEffectivePrice({ product: p, quantity: 1, user, storeCode, db });
    return {
      ...p,
      effectivePrice: pricing.unitPrice,
      recommendationReason: reason,
      score,
    };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function getUpsellProducts(db, sourceProduct, { limit = 3, user = null, storeCode = "default" } = {}) {
  if (!sourceProduct) return [];
  const sourcePricing = resolveEffectivePrice({ product: sourceProduct, quantity: 1, user, storeCode, db });
  const sourcePrice = sourcePricing.unitPrice;

  const products = (db.products || []).filter(
    (p) =>
      p.id !== sourceProduct.id &&
      p.published !== false &&
      p.status !== "discontinued" &&
      Math.max(0, (p.stockQty || 0) - (p.reservedQty || 0)) > 0
  );

  const candidates = products
    .map((p) => {
      const pricing = resolveEffectivePrice({ product: p, quantity: 1, user, storeCode, db });
      const priceDiff = Number((pricing.unitPrice - sourcePrice).toFixed(2));
      const sameCategory = p.categoryId && sourceProduct.categoryId && p.categoryId === sourceProduct.categoryId;
      if (priceDiff <= 0) return null;
      return {
        ...p,
        effectivePrice: pricing.unitPrice,
        priceDifference: priceDiff,
        upgradeReason: sameCategory ? "Premium tier in same category" : "Elevated atelier alternative",
        score: (sameCategory ? 30 : 10) + (p.rating || 4.5) * 2,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);

  return candidates.slice(0, limit);
}

export function processBackInStockReplenishment(db, productId) {
  ensureDiscoveryCollections(db);
  const product = (db.products || []).find((p) => p.id === productId && p.published !== false);
  if (!product) return { notifiedCount: 0 };

  const available = Math.max(0, (product.stockQty || 0) - (product.reservedQty || 0));
  if (available <= 0) return { notifiedCount: 0 };

  let notifiedCount = 0;
  for (const sub of db.backInStockSubscriptions) {
    if (sub.productId === productId && sub.status === "active") {
      sub.status = "notified";
      sub.notifiedAt = new Date().toISOString();
      sub.attempts = (sub.attempts || 0) + 1;
      notifiedCount += 1;
    }
  }
  return { notifiedCount };
}
