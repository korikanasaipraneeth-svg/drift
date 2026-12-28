import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { requirePermission } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { exportProductsCsv } from "@backend/services/enterprise-admin.service";

export const GET = withApiHandler(async () => {
  requirePermission("products:read");
  const db = ensureSeeded();
  const csv = exportProductsCsv(db);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="drift-products-export.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
});
