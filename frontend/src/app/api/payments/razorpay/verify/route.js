import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { verifyRazorpaySignature, isRazorpayConfigured } from "@backend/lib/payments";

export const POST = withApiHandler(async (request) => {
  if (!isRazorpayConfigured()) {
    throw new AppError("Razorpay is not configured.", 503, "PAYMENT_PROVIDER_NOT_CONFIGURED");
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await request.json();
  const valid = verifyRazorpaySignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
  });

  if (!valid) {
    throw new AppError("Invalid payment signature", 400, "INVALID_SIGNATURE");
  }

  return NextResponse.json({
    verified: true,
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
  });
});
