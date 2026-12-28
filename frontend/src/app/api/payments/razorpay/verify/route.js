import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { verifyRazorpaySignature, isRazorpayConfigured } from "@backend/lib/payments";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";

export const POST = withApiHandler(async (request) => {
  if (!isRazorpayConfigured()) {
    throw new AppError("Razorpay is not configured.", 503, "PAYMENT_PROVIDER_NOT_CONFIGURED");
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, driftOrderId } = await request.json();
  const valid = verifyRazorpaySignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
  });

  if (!valid) {
    throw new AppError("Invalid payment signature", 400, "INVALID_SIGNATURE");
  }

  const db = ensureSeeded();
  const now = new Date().toISOString();
  const driftOrder = (db.orders || []).find(
    (o) =>
      (driftOrderId && (o.id === driftOrderId || o.reference === driftOrderId)) ||
      (razorpay_order_id && o.razorpayOrderId === razorpay_order_id)
  );

  if (driftOrder) {
    if (driftOrder.paymentStatus === "paid" && driftOrder.razorpayPaymentId === razorpay_payment_id) {
      return NextResponse.json({
        verified: true,
        duplicate: true,
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        driftOrderId: driftOrder.id,
      });
    }
    driftOrder.paymentStatus = "paid";
    driftOrder.razorpayPaymentId = razorpay_payment_id;
    driftOrder.paidAt = now;
    if ((driftOrder.status || "").toLowerCase() === "pending") {
      driftOrder.status = "confirmed";
    }
    if (!Array.isArray(db.payments)) db.payments = [];
    const existingPay = db.payments.find(
      (p) => p.razorpayOrderId === razorpay_order_id || p.orderId === driftOrder.id
    );
    if (existingPay) {
      existingPay.status = "captured";
      existingPay.razorpayPaymentId = razorpay_payment_id;
      existingPay.verifiedAt = now;
    } else {
      db.payments.unshift({
        id: `pay-${Date.now()}`,
        orderId: driftOrder.id,
        reference: razorpay_payment_id,
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        customerId: driftOrder.customerId || "guest",
        amount: Number(driftOrder.total || 0),
        currency: driftOrder.currency || "INR",
        method: "razorpay",
        status: "captured",
        verifiedAt: now,
        createdAt: now,
      });
    }
    writeDb(db);
  }

  return NextResponse.json({
    verified: true,
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    driftOrderId: driftOrder?.id || null,
  });
});
