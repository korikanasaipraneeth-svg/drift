import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { requirePermission } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import {
  getSalesAnalytics,
  getAbandonedCartAnalytics,
} from "@backend/services/enterprise-admin.service";

export const GET = withApiHandler(async (request) => {
  requirePermission("reports:read");
  const db = ensureSeeded();
  const { searchParams } = new URL(request.url);
  const days = Math.min(365, Math.max(1, parseInt(searchParams.get("days") || "30", 10) || 30));

  return NextResponse.json({
    sales: getSalesAnalytics(db, { days }),
    abandonedCarts: getAbandonedCartAnalytics(db),
  });
});
