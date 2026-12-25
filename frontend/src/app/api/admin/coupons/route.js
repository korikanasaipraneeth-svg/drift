import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { requirePermission } from "@backend/lib/rbac";
import { listEntity, createCoupon } from "@backend/services/ecommerce.service";

export const GET = withApiHandler(async () => {
  requirePermission("coupons:read");
  return NextResponse.json({
    coupons: listEntity("coupons"),
    promotions: listEntity("promotions"),
  });
});

export const POST = withApiHandler(async (request) => {
  const user = requirePermission("coupons:write");
  const body = await request.json();
  const coupon = createCoupon(body, user);
  return NextResponse.json({ coupon }, { status: 201 });
});
