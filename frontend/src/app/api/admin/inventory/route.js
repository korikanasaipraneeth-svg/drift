import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requirePermission } from "@backend/lib/rbac";
import { listEntity, adjustStock } from "@backend/services/ecommerce.service";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";

export const GET = withApiHandler(async () => {
  requirePermission("inventory:read");
  const db = ensureSeeded();
  const products = listEntity("products");
  const warehouses = listEntity("warehouses");
  const stockMovements = listEntity("stockMovements");
  const transfers = Array.isArray(db.warehouseTransfers) ? db.warehouseTransfers : [];

  const lowStockAlerts = products
    .map((p) => {
      const onHand = Number(p.stockQty || 0);
      const reserved = Number(p.reservedQty || 0);
      const available = Math.max(0, onHand - reserved);
      const threshold = Number(p.lowStockThreshold ?? 5);
      if (available <= 0) {
        return { productId: p.id, name: p.name, sku: p.sku, available, reserved, threshold, status: "out_of_stock" };
      }
      if (available <= threshold) {
        return { productId: p.id, name: p.name, sku: p.sku, available, reserved, threshold, status: "low_stock" };
      }
      return null;
    })
    .filter(Boolean);

  const summary = {
    totalProducts: products.length,
    totalOnHand: products.reduce((s, p) => s + Number(p.stockQty || 0), 0),
    totalReserved: products.reduce((s, p) => s + Number(p.reservedQty || 0), 0),
    lowStockCount: lowStockAlerts.filter((a) => a.status === "low_stock").length,
    outOfStockCount: lowStockAlerts.filter((a) => a.status === "out_of_stock").length,
  };

  return NextResponse.json({
    products,
    warehouses,
    stockMovements,
    transfers,
    lowStockAlerts,
    summary,
  });
});

export const POST = withApiHandler(async (request) => {
  const user = requirePermission("inventory:write");
  const body = await request.json();

  if (body.action === "transfer") {
    const { sourceWarehouseId, destinationWarehouseId, productId, quantity, reason = "Inter-warehouse transfer" } = body;
    if (!sourceWarehouseId || !destinationWarehouseId || sourceWarehouseId === destinationWarehouseId) {
      throw new AppError("Valid distinct source and destination warehouses are required", 400, "INVALID_WAREHOUSE");
    }
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      throw new AppError("Transfer quantity must be positive", 400, "INVALID_QUANTITY");
    }
    const db = ensureSeeded();
    const product = (db.products || []).find((p) => p.id === productId);
    if (!product) throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
    const available = Math.max(0, Number(product.stockQty || 0) - Number(product.reservedQty || 0));
    if (qty > available) {
      throw new AppError(`Insufficient available stock (${available}) for transfer`, 400, "INSUFFICIENT_STOCK");
    }

    if (!Array.isArray(db.warehouseTransfers)) db.warehouseTransfers = [];
    if (!Array.isArray(db.stockMovements)) db.stockMovements = [];
    const now = new Date().toISOString();
    const transfer = {
      id: `trf-${Date.now()}`,
      reference: `TRF-${Date.now().toString().slice(-6)}`,
      productId: product.id,
      productName: product.name,
      sourceWarehouseId,
      destinationWarehouseId,
      quantity: qty,
      reason: String(reason).trim().slice(0, 300),
      status: "completed",
      initiatedBy: user.id,
      createdAt: now,
      completedAt: now,
    };
    db.warehouseTransfers.unshift(transfer);
    db.stockMovements.unshift({
      id: `mov-${Date.now()}`,
      productId: product.id,
      type: "warehouse_transfer",
      quantity: qty,
      sourceWarehouseId,
      destinationWarehouseId,
      reference: transfer.reference,
      reason: transfer.reason,
      createdAt: now,
    });
    writeDb(db);
    return NextResponse.json({ transfer }, { status: 201 });
  }

  const result = adjustStock(body, user);
  return NextResponse.json(result);
});
