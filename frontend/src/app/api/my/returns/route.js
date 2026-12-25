import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";

export const GET = withApiHandler(async () => {
  const user = requireAuth();
  const db = ensureSeeded();
  const returns = (db.returns || []).filter((r) => r.customerId === user.id);
  return NextResponse.json({ returns });
});

export const POST = withApiHandler(async (request) => {
  const user = requireAuth();
  const db = ensureSeeded();
  const body = await request.json();
  const { orderId, reason, items } = body;

  const order = (db.orders || []).find((o) => o.id === orderId && o.customerId === user.id);
  if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
  if (!reason) throw new AppError("Return reason is required", 400, "VALIDATION_ERROR");

  // Validate 30-day return window
  const ageDays = (Date.now() - new Date(order.createdAt).getTime()) / 86400000;
  if (ageDays > 30) {
    throw new AppError("Return window (30 days) has expired for this order", 400, "RETURN_WINDOW_EXPIRED");
  }

  const ret = {
    id: `ret-${Date.now()}`,
    reference: `RET-${Date.now().toString().slice(-5)}`,
    orderId: order.id,
    orderReference: order.reference,
    customerId: user.id,
    reason: reason.trim(),
    items: items || order.items,
    status: "requested",
    refundStatus: "pending",
    createdAt: new Date().toISOString(),
  };
  if (!db.returns) db.returns = [];
  db.returns.unshift(ret);
  writeDb(db);
  return NextResponse.json({ returnRequest: ret }, { status: 201 });
});
