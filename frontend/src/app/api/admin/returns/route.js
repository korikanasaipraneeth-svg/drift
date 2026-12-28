import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requirePermission } from "@backend/lib/rbac";
import { listEntity, processReturn } from "@backend/services/ecommerce.service";
import { createRazorpayRefund, isRazorpayConfigured } from "@backend/lib/payments";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";

export const GET = withApiHandler(async () => {
  requirePermission("returns:read");
  return NextResponse.json({
    returns: listEntity("returns"),
    refunds: listEntity("refunds"),
    exchanges: listEntity("exchanges"),
  });
});

export const PATCH = withApiHandler(async (request) => {
  const user = requirePermission("returns:write");
  const body = await request.json();

  if (body.action === "process_refund") {
    const { refundId, amount, notes = "" } = body;
    const db = ensureSeeded();
    const refund = (db.refunds || []).find((r) => r.id === refundId);
    if (!refund) throw new AppError("Refund record not found", 404, "REFUND_NOT_FOUND");
    if (["processed", "refunded"].includes((refund.status || "").toLowerCase())) {
      throw new AppError("Refund has already been processed", 400, "DUPLICATE_REFUND");
    }

    const order = (db.orders || []).find((o) => o.id === refund.orderId);
    const maxRefundable = Number(order?.total || refund.amount || 0);
    const refundAmount = amount !== undefined ? Number(amount) : Number(refund.amount || 0);
    if (!Number.isFinite(refundAmount) || refundAmount <= 0 || refundAmount > maxRefundable) {
      throw new AppError("Invalid refund amount", 400, "INVALID_REFUND_AMOUNT");
    }

    const now = new Date().toISOString();
    if (order?.razorpayPaymentId && isRazorpayConfigured()) {
      const rpRefund = await createRazorpayRefund({
        paymentId: order.razorpayPaymentId,
        amountInSmallestUnit: Math.round(refundAmount * 100),
        notes: { refundId: refund.id, orderId: order.id, adminId: user.id, notes },
      });
      refund.providerRefundId = rpRefund.id;
      refund.status = rpRefund.status === "processed" ? "processed" : "processing";
    } else {
      refund.status = "processing";
    }

    refund.amount = refundAmount;
    refund.approvedBy = user.id;
    refund.approvedAt = now;
    if (order) {
      order.refundStatus = refundAmount < maxRefundable ? "partially_refunded" : refund.status;
    }
    writeDb(db);
    return NextResponse.json({ refund });
  }

  const ret = processReturn(body.returnId, body.action, user);
  return NextResponse.json({ returnRequest: ret });
});
