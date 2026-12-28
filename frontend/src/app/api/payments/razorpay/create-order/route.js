import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { createRazorpayOrder, isRazorpayConfigured } from "@backend/lib/payments";

export const POST = withApiHandler(async (request) => {
  if (!isRazorpayConfigured()) {
    throw new AppError(
      "Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in environment variables.",
      503,
      "PAYMENT_PROVIDER_NOT_CONFIGURED"
    );
  }

  const body = await request.json();
  const amount = Number(body.amount);
  const currency = body.currency || "INR";
  const receipt = body.receipt || `rcpt_${Date.now()}`;

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new AppError("Valid positive amount is required", 400, "VALIDATION_ERROR");
  }

  const order = await createRazorpayOrder({
    amountInSmallestUnit: Math.round(amount * 100),
    currency,
    receipt,
    notes: body.notes || {},
  });

  return NextResponse.json({
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: process.env.RAZORPAY_KEY_ID,
  });
});
