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

  let orders = (db.orders || []).filter((o) => o.customerId === user.id);

  if (q) {
    orders = orders.filter(
      (o) =>
        (o.reference && o.reference.toLowerCase().includes(q)) ||
        (o.id && o.id.toLowerCase().includes(q))
    );
  }
  if (status && status !== "all") {
    orders = orders.filter((o) => (o.status || "").toLowerCase() === status);
  }

  return NextResponse.json({ orders });
});
