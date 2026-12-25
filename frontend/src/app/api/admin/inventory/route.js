import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { requirePermission } from "@backend/lib/rbac";
import { listEntity, adjustStock } from "@backend/services/ecommerce.service";

export const GET = withApiHandler(async () => {
  requirePermission("inventory:read");
  return NextResponse.json({
    products: listEntity("products"),
    warehouses: listEntity("warehouses"),
    stockMovements: listEntity("stockMovements"),
  });
});

export const POST = withApiHandler(async (request) => {
  const user = requirePermission("inventory:write");
  const body = await request.json();
  const result = adjustStock(body, user);
  return NextResponse.json(result);
});
