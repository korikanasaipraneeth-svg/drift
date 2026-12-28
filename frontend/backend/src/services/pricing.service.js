/**
 * Centralized Pricing Service (Odoo product.pricelist / product.pricelist.item equivalent)
 * Evaluates customer-specific, group-specific, store-specific, variant-specific,
 * and quantity-based pricing rules on the server.
 */

export function resolveEffectivePrice({
  product,
  variant = null,
  quantity = 1,
  user = null,
  storeCode = "default",
  db = {},
  now = new Date(),
}) {
  if (!product) {
    throw new Error("Product is required for price calculation");
  }

  const baseRegular =
    variant?.price != null
      ? Number(variant.price)
      : Number(product.regularPrice ?? product.price ?? 0);

  const publicSale =
    product.salePrice != null && Number(product.salePrice) < baseRegular
      ? Number(product.salePrice)
      : null;

  let bestPrice = publicSale ?? baseRegular;
  let appliedRule = publicSale
    ? { source: "public_sale", pricelistName: "Public Sale", discountType: "sale" }
    : { source: "base", pricelistName: "Standard", discountType: "none" };

  const pricelists = Array.isArray(db.pricelists) ? db.pricelists : [];
  const customerGroups = Array.isArray(db.customerGroups) ? db.customerGroups : [];
  const userGroupIds = new Set(
    [
      ...(Array.isArray(user?.groupIds) ? user.groupIds : []),
      ...(user?.tier ? customerGroups.filter((g) => g.code === user.tier).map((g) => g.id) : []),
    ].filter(Boolean)
  );

  const eligibleLists = pricelists
    .filter((pl) => {
      if (pl.isActive === false) return false;
      if (pl.startsAt && new Date(pl.startsAt) > now) return false;
      if (pl.endsAt && new Date(pl.endsAt) < now) return false;
      if (pl.storeCode && pl.storeCode !== storeCode && pl.storeCode !== "all") return false;
      if (pl.customerId && pl.customerId !== user?.id) return false;
      if (pl.customerGroupId && !userGroupIds.has(pl.customerGroupId)) return false;
      // Restricted pricelists require matching user or group
      if ((pl.customerId || pl.customerGroupId) && !user) return false;
      return true;
    })
    .sort((a, b) => (a.priority ?? 10) - (b.priority ?? 10));

  for (const pl of eligibleLists) {
    const rules = Array.isArray(pl.rules) ? pl.rules : [];
    const matchingRules = rules
      .filter((r) => {
        if (r.startsAt && new Date(r.startsAt) > now) return false;
        if (r.endsAt && new Date(r.endsAt) < now) return false;
        if ((r.minQuantity ?? 1) > quantity) return false;
        if (r.variantId && variant?.id && r.variantId !== variant.id) return false;
        if (r.productId && r.productId !== product.id) return false;
        return true;
      })
      .sort((a, b) => (b.minQuantity ?? 1) - (a.minQuantity ?? 1));

    for (const rule of matchingRules) {
      let candidate = baseRegular;
      const val = Number(rule.discountVal ?? 0);
      if (rule.discountType === "percentage") {
        candidate = Math.max(0, Number((baseRegular * (1 - val / 100)).toFixed(2)));
      } else if (rule.discountType === "fixed_price") {
        candidate = Math.max(0, Number(val.toFixed(2)));
      } else if (rule.discountType === "fixed_discount") {
        candidate = Math.max(0, Number((baseRegular - val).toFixed(2)));
      }

      if (candidate < bestPrice) {
        bestPrice = candidate;
        appliedRule = {
          source: "pricelist",
          pricelistId: pl.id,
          pricelistName: pl.name,
          ruleId: rule.id,
          discountType: rule.discountType,
          discountVal: val,
          minQuantity: rule.minQuantity ?? 1,
        };
      }
    }
  }

  return {
    basePrice: Number(baseRegular.toFixed(2)),
    unitPrice: Number(bestPrice.toFixed(2)),
    lineTotal: Number((bestPrice * quantity).toFixed(2)),
    savingsPerUnit: Number(Math.max(0, baseRegular - bestPrice).toFixed(2)),
    appliedRule,
  };
}
