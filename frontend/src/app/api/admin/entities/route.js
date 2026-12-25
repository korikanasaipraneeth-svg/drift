import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requireAuth, hasPermission } from "@backend/lib/rbac";
import { listEntity } from "@backend/services/ecommerce.service";

export const dynamic = "force-dynamic";

const ENTITY_PERMISSION_MAP = {
  customers: "customers:read",
  payments: "payments:read",
  shipments: "shipping:read",
  refunds: "refunds:read",
  attributes: "attributes:read",
  variants: "variants:read",
  warehouses: "warehouses:read",
  stockMovements: "inventory:read",
  promotions: "promotions:read",
  reviews: "reviews:read",
  auditLogs: "overview:read",
  users: "settings:read",
};

export const GET = withApiHandler(async (request) => {
  const user = requireAuth();
  const { searchParams } = new URL(request.url);
  const entity = searchParams.get("entity");
  const perm = ENTITY_PERMISSION_MAP[entity];
  if (!perm) {
    throw new AppError("Invalid or unsupported entity.", 400);
  }
  if (!hasPermission(user.role, perm)) {
    throw new AppError(`Forbidden: missing permission '${perm}'.`, 403);
  }
  return NextResponse.json({ [entity]: listEntity(entity) });
});
