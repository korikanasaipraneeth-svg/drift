import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { requirePermission } from "@backend/lib/rbac";
import { getAdminOverview } from "@backend/services/ecommerce.service";

export const dynamic = "force-dynamic";

export const GET = withApiHandler(async () => {
  requirePermission("overview:read");
  const data = getAdminOverview();
  return NextResponse.json(data);
});
