import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";

export const GET = withApiHandler(async (request) => {
  const user = requireAuth();
  const db = ensureSeeded();
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const status = (searchParams.get("status") || "").trim().toLowerCase();
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "10", 10) || 10));

  let invoices = (db.invoices || []).filter((inv) => inv.customerId === user.id);

  if (q) {
    invoices = invoices.filter(
      (inv) =>
        (inv.number && inv.number.toLowerCase().includes(q)) ||
        (inv.id && inv.id.toLowerCase().includes(q)) ||
        (inv.orderId && inv.orderId.toLowerCase().includes(q))
    );
  }
  if (status && status !== "all") {
    invoices = invoices.filter((inv) => (inv.status || "").toLowerCase() === status);
  }

  const total = invoices.length;
  const start = (page - 1) * limit;
  const paginated = invoices.slice(start, start + limit);

  return NextResponse.json({
    invoices: paginated,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});
