import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { createRazorpayOrder, isRazorpayConfigured } from "@backend/lib/payments";
import { getSessionUser } from "@backend/lib/auth";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";

export const POST = withApiHandler(async (request) => {
  if (!isRazorpayConfigured()) {
    throw new AppError(
      "Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in environment variables.",
      503,
      "PAYMENT_PROVIDER_NOT_CONFIGURED"
    );
  }

  const body = await request.json();
  const { driftOrderId, guestToken } = body;
  const user = getSessionUser();
  const db = ensureSeeded();

  let amount = Number(body.amount);
  let currency = body.currency || "INR";
  let receipt = body.receipt || `rcpt_${Date.now()}`;
  let driftOrder = null;

  if (driftOrderId) {
    driftOrder = (db.orders || []).find((o) => o.id === driftOrderId || o.reference === driftOrderId);
    if (!driftOrder) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
    const isOwner = (user && driftOrder.customerId === user.id) || (guestToken && driftOrder.guestToken === guestToken);
    if (!isOwner) throw new AppError("Unauthorized order access", 403, "FORBIDDEN");
    if (driftOrder.paymentStatus === "paid") {
      throw new AppError("Order is already paid", 400, "ALREADY_PAID");
    }
    amount = Number(driftOrder.total);
    currency = driftOrder.currency || "INR";
    receipt = driftOrder.reference || driftOrder.id;
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new AppError("Valid positive amount is required", 400, "VALIDATION_ERROR");
  }

  const order = await createRazorpayOrder({
    amountInSmallestUnit: Math.round(amount * 100),
    currency,
    receipt,
    notes: { ...(body.notes || {}), ...(driftOrder ? { driftOrderId: driftOrder.id } : {}) },
  });

  if (driftOrder) {
    driftOrder.razorpayOrderId = order.id;
    if (!Array.isArray(db.payments)) db.payments = [];
    db.payments.unshift({
      id: `pay-${Date.now()}`,
      orderId: driftOrder.id,
      reference: order.id,
      razorpayOrderId: order.id,
      customerId: driftOrder.customerId || "guest",
      amount,
      currency: order.currency,
      method: "razorpay",
      status: "created",
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
  }

  return NextResponse.json({
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: process.env.RAZORPAY_KEY_ID,
  });
});
