import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { ensurePortalCollections } from "@backend/services/portal.service";

export const GET = withApiHandler(async (request) => {
  const user = requireAuth();
  const db = ensurePortalCollections(ensureSeeded());
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const status = (searchParams.get("status") || "").trim().toLowerCase();
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "10", 10) || 10));

  let quotations = (db.quotations || []).filter((qt) => qt.customerId === user.id);

  if (q) {
    quotations = quotations.filter(
      (qt) =>
        (qt.number && qt.number.toLowerCase().includes(q)) ||
        (qt.id && qt.id.toLowerCase().includes(q))
    );
  }
  if (status && status !== "all") {
    quotations = quotations.filter((qt) => (qt.status || "").toLowerCase() === status);
  }

  const total = quotations.length;
  const start = (page - 1) * limit;

  return NextResponse.json({
    quotations: quotations.slice(start, start + limit),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});
