export function ensureEnterpriseCollections(db) {
  if (!Array.isArray(db.warehouses) || db.warehouses.length === 0) {
    db.warehouses = [
      { id: "wh-nyc", code: "NYC-01", name: "New York Flagship Warehouse", location: "New York, US", isActive: true },
      { id: "wh-bom", code: "BOM-01", name: "Mumbai Atelier Hub", location: "Mumbai, IN", isActive: true },
    ];
  }
  if (!Array.isArray(db.stockMovements)) db.stockMovements = [];
  if (!Array.isArray(db.suppliers)) {
    db.suppliers = [
      { id: "sup-milan", code: "MILAN-TEX", name: "Milano Atelier Textiles", leadTimeDays: 5, isActive: true },
    ];
  }
  if (!Array.isArray(db.dropshipOrders)) db.dropshipOrders = [];
  if (!Array.isArray(db.marketplaceConnections)) {
    db.marketplaceConnections = [
      { id: "mkt-amazon", provider: "amazon", name: "Amazon Seller Central", status: "not_configured", lastSyncAt: null },
      { id: "mkt-etsy", provider: "etsy", name: "Etsy Shop", status: "not_configured", lastSyncAt: null },
    ];
  }
  if (!Array.isArray(db.builderPages)) {
    db.builderPages = [
      {
        id: "pg-home-editorial",
        slug: "editorial-lookbook",
        title: "Autumn/Winter Editorial Lookbook",
        status: "published",
        sections: [
          { id: "sec-1", type: "hero", heading: "Quiet Luxury, Tailored.", subheading: "Crafted in small batches." },
        ],
        version: 1,
        updatedAt: new Date().toISOString(),
      },
    ];
  }
  if (!Array.isArray(db.subscriptions)) db.subscriptions = [];
  if (!Array.isArray(db.digitalEntitlements)) db.digitalEntitlements = [];
  return db;
}

export function getSalesAnalytics(db, { days = 30 } = {}) {
  const cutoff = Date.now() - days * 86400000;
  const orders = (db.orders || []).filter((o) => new Date(o.createdAt).getTime() >= cutoff);
  const completed = orders.filter((o) => o.status !== "cancelled" && o.paymentStatus === "paid");
  const cancelled = orders.filter((o) => o.status === "cancelled");
  const refunds = (db.refunds || []).filter((r) => r.status === "completed");

  const grossSales = completed.reduce((s, o) => s + Number(o.total || 0), 0);
  const refundTotal = refunds.reduce((s, r) => s + Number(r.amount || 0), 0);
  const netSales = Math.max(0, grossSales - refundTotal);
  const discountTotal = completed.reduce((s, o) => s + Number(o.discount || 0), 0);
  const taxTotal = completed.reduce((s, o) => s + Number(o.tax || 0), 0);

  return {
    periodDays: days,
    completedOrders: completed.length,
    cancelledOrders: cancelled.length,
    grossSales: Number(grossSales.toFixed(2)),
    netSales: Number(netSales.toFixed(2)),
    refundTotal: Number(refundTotal.toFixed(2)),
    discountTotal: Number(discountTotal.toFixed(2)),
    taxTotal: Number(taxTotal.toFixed(2)),
    averageOrderValue: completed.length > 0 ? Number((grossSales / completed.length).toFixed(2)) : 0,
  };
}

export function getAbandonedCartAnalytics(db) {
  const carts = Object.entries(db.carts || {});
  const cutoff = Date.now() - 60 * 60 * 1000;
  const abandoned = carts.filter(([, c]) => {
    if (!c || !Array.isArray(c.items) || c.items.length === 0) return false;
    const updated = c.updatedAt ? new Date(c.updatedAt).getTime() : 0;
    return updated === 0 || updated <= cutoff;
  });

  const totalValue = abandoned.reduce(
    (sum, [, c]) => sum + c.items.reduce((s, i) => s + Number(i.unitPrice || 0) * Number(i.quantity || 1), 0),
    0
  );
  const recoveredCount = abandoned.filter(([, c]) => Boolean(c.recoveredOrderId)).length;

  return {
    abandonedCarts: abandoned.length,
    abandonedValue: Number(totalValue.toFixed(2)),
    recoveredCarts: recoveredCount,
    recoveryRate: abandoned.length > 0 ? Number(((recoveredCount / abandoned.length) * 100).toFixed(1)) : 0,
  };
}

export function exportProductsCsv(db) {
  const headers = ["id", "sku", "name", "regularPrice", "salePrice", "stockQty", "brand", "published"];
  const rows = (db.products || []).map((p) =>
    [
      p.id,
      p.sku || "",
      `"${String(p.name || "").replace(/"/g, '""')}"`,
      p.regularPrice ?? 0,
      p.salePrice ?? "",
      p.stockQty ?? 0,
      `"${String(p.brand || "DRIFT").replace(/"/g, '""')}"`,
      p.published !== false,
    ].join(",")
  );
  return [headers.join(","), ...rows].join("\n");
}

export function buildGa4PurchasePayload(order) {
  return {
    event: "purchase",
    ecommerce: {
      transaction_id: order.reference || order.id,
      currency: order.currency || "USD",
      value: Number(order.total || 0),
      tax: Number(order.tax || 0),
      shipping: Number(order.shipping || 0),
      coupon: order.couponCode || undefined,
      items: (order.items || []).map((item) => ({
        item_id: item.sku || item.productId,
        item_name: item.name,
        price: Number(item.unitPrice || 0),
        quantity: Number(item.quantity || 1),
      })),
    },
  };
}
