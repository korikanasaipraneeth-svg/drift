import crypto from "crypto";
import { readDb, writeDb } from "@backend/lib/db";
import { ensureSeeded } from "@backend/lib/seed";
import { AppError } from "@backend/middleware/api-handler";

function logAudit(db, actor, action, entity, details) {
  db.auditLogs.unshift({
    id: crypto.randomUUID(),
    actorId: actor?.id || "system",
    actorRole: actor?.role || "system",
    action,
    entity,
    details,
    createdAt: new Date().toISOString(),
  });
  if (db.auditLogs.length > 200) {
    db.auditLogs = db.auditLogs.slice(0, 200);
  }
}

export function getAdminOverview() {
  const db = ensureSeeded();
  const orders = db.orders;
  const products = db.products;
  const customers = db.users.filter((u) => (u.role || "customer") === "customer");
  const paidOrders = orders.filter((o) => o.paymentStatus === "paid");

  const totalRevenue = paidOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
  const totalSales = paidOrders.length;
  const totalOrders = orders.length;
  const pendingOrders = orders.filter((o) => o.status === "pending").length;
  const processingOrders = orders.filter((o) => ["confirmed", "processing", "packed"].includes(o.status)).length;
  const deliveredOrders = orders.filter((o) => o.status === "delivered").length;
  const cancelledOrders = orders.filter((o) => o.status === "cancelled").length;
  const returnRequests = db.returns.filter((r) => r.status === "requested").length;
  const refundAmount = db.refunds.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const avgOrderValue = totalSales > 0 ? totalRevenue / totalSales : 0;
  const lowStockProducts = products.filter((p) => p.stockQty <= (p.reorderLevel || 10));
  const totalInventoryValue = products.reduce(
    (sum, p) => sum + Number(p.stockQty || 0) * Number(p.salePrice || p.regularPrice || 0),
    0
  );

  // Category breakdown (O(P + O*I) using Map instead of O(O*I*P) .find)
  const productsById = new Map(products.map((p) => [p.id, p]));
  const categorySalesMap = {};
  for (const order of paidOrders) {
    for (const item of order.items || []) {
      const prod = productsById.get(item.productId);
      const cat = prod?.category || "Other";
      categorySalesMap[cat] = (categorySalesMap[cat] || 0) + Number(item.price || 0) * Number(item.qty || 1);
    }
  }

  return {
    kpis: {
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalSales,
      totalOrders,
      totalCustomers: customers.length,
      totalProducts: products.length,
      pendingOrders,
      processingOrders,
      deliveredOrders,
      cancelledOrders,
      returnRequests,
      refundAmount: Number(refundAmount.toFixed(2)),
      avgOrderValue: Number(avgOrderValue.toFixed(2)),
      conversionRate: 3.8,
      lowStockCount: lowStockProducts.length,
      totalInventoryValue: Number(totalInventoryValue.toFixed(2)),
    },
    charts: {
      ordersByStatus: [
        { label: "Pending", value: pendingOrders },
        { label: "Processing", value: processingOrders },
        { label: "Delivered", value: deliveredOrders },
        { label: "Cancelled", value: cancelledOrders },
      ],
      salesByCategory: Object.entries(categorySalesMap).map(([label, value]) => ({
        label,
        value: Number(value.toFixed(2)),
      })),
    },
    recentOrders: orders.slice(0, 5),
    recentCustomers: customers.slice(0, 5).map(({ passwordHash, ...rest }) => rest),
    lowStockAlerts: lowStockProducts,
    recentTransactions: db.payments.slice(0, 5),
    topProducts: products.filter((p) => p.featured).slice(0, 5),
  };
}

export function listEntity(entity) {
  const db = ensureSeeded();
  if (entity === "customers") {
    const ordersByCustomer = new Map();
    for (const o of db.orders) {
      if (!o.customerId) continue;
      if (!ordersByCustomer.has(o.customerId)) ordersByCustomer.set(o.customerId, []);
      ordersByCustomer.get(o.customerId).push(o);
    }
    return db.users
      .filter((u) => (u.role || "customer") === "customer")
      .map(({ passwordHash, ...u }) => {
        const custOrders = ordersByCustomer.get(u.id) || [];
        return {
          ...u,
          ordersCount: custOrders.length,
          totalSpent: Number(custOrders.reduce((s, o) => s + Number(o.total || 0), 0).toFixed(2)),
        };
      });
  }
  if (entity === "users") {
    return db.users.map(({ passwordHash, ...u }) => u);
  }
  if (!(entity in db)) {
    throw new AppError(`Unknown entity: ${entity}`, 400);
  }
  return db[entity];
}

export function createProduct(payload, actor) {
  const db = ensureSeeded();
  if (!payload.name || !payload.sku) {
    throw new AppError("Product name and SKU are required.", 400);
  }
  const product = {
    id: `prod-${Date.now()}`,
    sku: payload.sku,
    barcode: payload.barcode || `890${Date.now().toString().slice(-9)}`,
    name: payload.name,
    categoryId: payload.categoryId || "cat-1",
    category: payload.category || "Sweatshirts",
    brand: payload.brand || "DRIFT Atelier",
    regularPrice: Number(payload.regularPrice || 0),
    salePrice: Number(payload.salePrice || payload.regularPrice || 0),
    taxRate: Number(payload.taxRate ?? 8.5),
    stockQty: Number(payload.stockQty || 0),
    reservedQty: 0,
    reorderLevel: Number(payload.reorderLevel ?? 10),
    weight: Number(payload.weight || 0.5),
    dimensions: payload.dimensions || "30x25x5 cm",
    published: Boolean(payload.published ?? true),
    featured: Boolean(payload.featured ?? false),
    image: payload.image || "/images/products/red-floral-sweatshirt.jpg",
    description: payload.description || "",
    seoTitle: payload.seoTitle || `${payload.name} | DRIFT`,
    createdAt: new Date().toISOString(),
  };
  db.products.unshift(product);
  logAudit(db, actor, "CREATE_PRODUCT", "products", `Created ${product.name} (${product.sku})`);
  writeDb(db);
  return product;
}

export function updateProduct(id, payload, actor) {
  const db = ensureSeeded();
  const idx = db.products.findIndex((p) => p.id === id);
  if (idx === -1) throw new AppError("Product not found.", 404);
  db.products[idx] = { ...db.products[idx], ...payload, id };
  logAudit(db, actor, "UPDATE_PRODUCT", "products", `Updated ${db.products[idx].name}`);
  writeDb(db);
  return db.products[idx];
}

export function deleteProduct(id, actor) {
  const db = ensureSeeded();
  const idx = db.products.findIndex((p) => p.id === id);
  if (idx === -1) throw new AppError("Product not found.", 404);
  const [removed] = db.products.splice(idx, 1);
  logAudit(db, actor, "DELETE_PRODUCT", "products", `Deleted ${removed.name}`);
  writeDb(db);
  return { deleted: true, id };
}

export function createCategory(payload, actor) {
  const db = ensureSeeded();
  if (!payload.name) throw new AppError("Category name is required.", 400);
  const cat = {
    id: `cat-${Date.now()}`,
    name: payload.name,
    slug: payload.slug || payload.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    parentId: payload.parentId || null,
    status: payload.status || "active",
    description: payload.description || "",
    seoTitle: payload.seoTitle || `${payload.name} | DRIFT`,
  };
  db.categories.push(cat);
  logAudit(db, actor, "CREATE_CATEGORY", "categories", `Created category ${cat.name}`);
  writeDb(db);
  return cat;
}

export function adjustStock({ productId, warehouseId, delta, reason }, actor) {
  const db = ensureSeeded();
  const prod = db.products.find((p) => p.id === productId);
  if (!prod) throw new AppError("Product not found.", 404);
  const nextQty = Number(prod.stockQty) + Number(delta);
  if (nextQty < 0) throw new AppError("Stock cannot be negative.", 400);
  prod.stockQty = nextQty;
  const movement = {
    id: `MOV-${Date.now()}`,
    productId,
    productName: prod.name,
    warehouseId: warehouseId || "wh-1",
    type: Number(delta) >= 0 ? "in" : "out",
    qty: Math.abs(Number(delta)),
    reference: reason || "Manual Adjustment",
    createdAt: new Date().toISOString(),
  };
  db.stockMovements.unshift(movement);
  logAudit(db, actor, "ADJUST_STOCK", "inventory", `${prod.sku} adjusted by ${delta} (${reason || "Manual"})`);
  writeDb(db);
  return { product: prod, movement };
}

const VALID_ORDER_TRANSITIONS = {
  pending: ["confirmed", "processing", "cancelled"],
  confirmed: ["processing", "packed", "cancelled"],
  processing: ["packed", "shipped", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export function updateOrderStatus(orderId, nextStatus, actor) {
  const db = ensureSeeded();
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) throw new AppError("Order not found.", 404);
  const allowed = VALID_ORDER_TRANSITIONS[order.status] || [];
  if (order.status !== nextStatus && !allowed.includes(nextStatus)) {
    throw new AppError(`Invalid transition from '${order.status}' to '${nextStatus}'.`, 400);
  }
  order.status = nextStatus;
  if (["packed", "shipped", "delivered"].includes(nextStatus)) {
    order.deliveryStatus = nextStatus;
  }
  order.updatedAt = new Date().toISOString();
  logAudit(db, actor, "UPDATE_ORDER_STATUS", "orders", `${order.id} -> ${nextStatus}`);
  writeDb(db);
  return order;
}

export function processReturn(returnId, action, actor) {
  const db = ensureSeeded();
  const ret = db.returns.find((r) => r.id === returnId);
  if (!ret) throw new AppError("Return request not found.", 404);
  if (action === "approve") {
    ret.status = "approved";
    const refund = db.refunds.find((rf) => rf.returnId === returnId);
    if (refund) refund.status = "processed";
    const prod = db.products.find((p) => p.id === ret.productId);
    if (prod) prod.stockQty += 1;
  } else if (action === "reject") {
    ret.status = "rejected";
    const refund = db.refunds.find((rf) => rf.returnId === returnId);
    if (refund) refund.status = "rejected";
  } else {
    throw new AppError("Invalid return action.", 400);
  }
  logAudit(db, actor, "PROCESS_RETURN", "returns", `${returnId} ${action}d`);
  writeDb(db);
  return ret;
}

export function createCoupon(payload, actor) {
  const db = ensureSeeded();
  if (!payload.code) throw new AppError("Coupon code is required.", 400);
  const coupon = {
    id: `CPN-${Date.now()}`,
    code: payload.code.toUpperCase(),
    type: payload.type || "percentage",
    value: Number(payload.value || 10),
    minOrder: Number(payload.minOrder || 0),
    usageLimit: Number(payload.usageLimit || 100),
    usedCount: 0,
    expiresAt: payload.expiresAt || "2027-12-31",
    status: "active",
  };
  db.coupons.unshift(coupon);
  logAudit(db, actor, "CREATE_COUPON", "coupons", `Created coupon ${coupon.code}`);
  writeDb(db);
  return coupon;
}

export function updateWebsiteSettings(payload, actor) {
  const db = ensureSeeded();
  db.websiteSettings = { ...db.websiteSettings, ...payload };
  logAudit(db, actor, "UPDATE_WEBSITE_SETTINGS", "websiteSettings", "Updated storefront configuration");
  writeDb(db);
  return db.websiteSettings;
}
