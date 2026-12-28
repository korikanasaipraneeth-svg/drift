import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { getSessionUser } from "@backend/lib/auth";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";

function findAuthorizedOrder(db, orderId, request) {
  const user = getSessionUser();
  const url = new URL(request.url);
  const guestToken = url.searchParams.get("token") || request.headers.get("x-guest-token");

  const order = (db.orders || []).find((o) => o.id === orderId || o.reference === orderId);
  if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");

  if (user && order.customerId === user.id) return { order, user };
  if (guestToken && order.guestToken && order.guestToken === guestToken) return { order, user: null };
  if (!user && !guestToken) throw new AppError("Authentication or guest token required", 401, "AUTH_REQUIRED");
  throw new AppError("You do not have permission to access this order", 403, "FORBIDDEN");
}

export const GET = withApiHandler(async (request, { params }) => {
  const db = ensureSeeded();
  const { order } = findAuthorizedOrder(db, params.orderId, request);

  const shipments = (db.shipments || []).filter((s) => s.orderId === order.id);
  const payments = (db.payments || []).filter((p) => p.orderId === order.id);
  const invoices = (db.invoices || []).filter((i) => i.orderId === order.id);
  const refunds = (db.refunds || []).filter((r) => r.orderId === order.id);

  return NextResponse.json({ order, shipments, payments, invoices, refunds });
});

export const POST = withApiHandler(async (request, { params }) => {
  const db = ensureSeeded();
  const { order } = findAuthorizedOrder(db, params.orderId, request);

  const { action, reason } = await request.json();
  if (action === "cancel") {
    if (!["pending", "confirmed", "preparing", "processing"].includes((order.status || "").toLowerCase())) {
      throw new AppError("This order can no longer be cancelled", 400, "CANNOT_CANCEL");
    }
    if (!reason || String(reason).trim().length < 3) {
      throw new AppError("Please provide a cancellation reason", 400, "VALIDATION_ERROR");
    }

    const now = new Date().toISOString();
    order.status = "cancelled";
    order.cancellationReason = String(reason).trim().slice(0, 500);
    order.cancelledAt = now;
    if (Array.isArray(order.statusHistory)) {
      order.statusHistory.push({ status: "cancelled", timestamp: now, note: order.cancellationReason });
    }

    // Restore inventory
    if (!Array.isArray(db.stockMovements)) db.stockMovements = [];
    for (const item of order.items || []) {
      const p = (db.products || []).find((pr) => pr.id === item.productId);
      if (p) {
        p.stockQty = (p.stockQty || 0) + Number(item.quantity || 0);
        db.stockMovements.unshift({
          id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          productId: p.id,
          type: "cancellation_restore",
          quantity: Number(item.quantity || 0),
          reference: order.reference,
          createdAt: now,
        });
      }
    }

    // Create refund_pending record only if order was paid (never mark unpaid orders as refunded)
    if (order.paymentStatus === "paid") {
      if (!Array.isArray(db.refunds)) db.refunds = [];
      const existingRefund = db.refunds.find((r) => r.orderId === order.id);
      if (!existingRefund) {
        db.refunds.unshift({
          id: `ref-${Date.now()}`,
          orderId: order.id,
          orderReference: order.reference,
          amount: Number(order.total || 0),
          currency: "USD",
          status: "refund_pending",
          reason: order.cancellationReason,
          createdAt: now,
        });
        order.refundStatus = "refund_pending";
      }
    }

    writeDb(db);
    return NextResponse.json({ order });
  }

  throw new AppError("Unsupported action", 400, "INVALID_ACTION");
});
