import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { requirePermission } from "@backend/lib/rbac";
import { listEntity, updateOrderStatus } from "@backend/services/ecommerce.service";

export const GET = withApiHandler(async () => {
  requirePermission("orders:read");
  return NextResponse.json({ orders: listEntity("orders") });
});

export const PATCH = withApiHandler(async (request) => {
  const user = requirePermission("orders:write");
  const body = await request.json();
  const order = updateOrderStatus(body.orderId, body.status, user);
  return NextResponse.json({ order });
});
