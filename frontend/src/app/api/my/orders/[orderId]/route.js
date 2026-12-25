import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";

export const GET = withApiHandler(async (_request, { params }) => {
  const user = requireAuth();
  const db = ensureSeeded();
  const order = (db.orders || []).find(
    (o) => (o.id === params.orderId || o.reference === params.orderId) && o.customerId === user.id
  );
  if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");

  const shipments = (db.shipments || []).filter((s) => s.orderId === order.id);
  const payments = (db.payments || []).filter((p) => p.orderId === order.id);
  const invoices = (db.invoices || []).filter((i) => i.orderId === order.id);

  return NextResponse.json({ order, shipments, payments, invoices });
});

export const POST = withApiHandler(async (request, { params }) => {
  const user = requireAuth();
  const db = ensureSeeded();
  const order = (db.orders || []).find(
    (o) => (o.id === params.orderId || o.reference === params.orderId) && o.customerId === user.id
  );
  if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");

  const { action } = await request.json();
  if (action === "cancel") {
    if (!["pending", "confirmed", "preparing"].includes((order.status || "").toLowerCase())) {
      throw new AppError("This order can no longer be cancelled", 400, "CANNOT_CANCEL");
    }
    order.status = "cancelled";
    writeDb(db);
    return NextResponse.json({ order });
  }

  throw new AppError("Unsupported action", 400, "INVALID_ACTION");
});
