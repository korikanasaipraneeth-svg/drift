import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";
import {
  ensureReturnCollections,
  validateReturnEligibility,
} from "@backend/services/returns-reconciliation.service";

export const GET = withApiHandler(async () => {
  const user = requireAuth();
  const db = ensureReturnCollections(ensureSeeded());
  const returns = (db.returns || []).filter((r) => r.customerId === user.id);
  const reasons = (db.returnReasons || []).filter((r) => r.enabled !== false);
  const returnShipments = (db.returnShipments || []).filter((s) => s.customerId === user.id);
  return NextResponse.json({ returns, reasons, returnShipments });
});

export const POST = withApiHandler(async (request) => {
  const user = requireAuth();
  const db = ensureReturnCollections(ensureSeeded());
  const body = await request.json();
  const { orderId, reason, comments = "", items } = body;

  const order = (db.orders || []).find((o) => o.id === orderId && o.customerId === user.id);
  if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");

  const requestedItems = Array.isArray(items) && items.length > 0 ? items : order.items || [];
  const check = validateReturnEligibility(db, order, requestedItems, reason, comments);
  if (!check.eligible) {
    throw new AppError(check.error, 400, "RETURN_NOT_ELIGIBLE");
  }

  const totalRefundEstimate = check.validatedItems.reduce(
    (sum, item) => sum + Number(item.lineRefundAmount || 0),
    0
  );

  const ret = {
    id: `ret-${Date.now()}`,
    reference: `RET-${Date.now().toString().slice(-5)}`,
    orderId: order.id,
    orderReference: order.reference,
    customerId: user.id,
    reason: check.reasonSnapshot,
    reasonCode: reason,
    comments: String(comments || "").trim().slice(0, 500),
    items: check.validatedItems,
    refundEstimate: Number(totalRefundEstimate.toFixed(2)),
    status: "requested",
    refundStatus: "pending",
    createdAt: new Date().toISOString(),
  };

  db.returns.unshift(ret);
  writeDb(db);
  return NextResponse.json({ returnRequest: ret }, { status: 201 });
});

export const PATCH = withApiHandler(async (request) => {
  const user = requireAuth();
  const db = ensureReturnCollections(ensureSeeded());
  const { returnId, action } = await request.json();

  const ret = (db.returns || []).find((r) => r.id === returnId && r.customerId === user.id);
  if (!ret) throw new AppError("Return request not found", 404, "RETURN_NOT_FOUND");

  if (action === "cancel") {
    if (ret.status !== "requested") {
      throw new AppError("Only pending return requests can be cancelled", 400, "CANNOT_CANCEL");
    }
    ret.status = "cancelled";
    ret.cancelledAt = new Date().toISOString();
    writeDb(db);
    return NextResponse.json({ returnRequest: ret });
  }

  throw new AppError("Unsupported return action", 400, "INVALID_ACTION");
});
