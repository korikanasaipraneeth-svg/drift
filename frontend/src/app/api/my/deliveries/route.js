import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";

export const GET = withApiHandler(async () => {
  const user = requireAuth();
  const db = ensureSeeded();
  const orderIds = (db.orders || []).filter((o) => o.customerId === user.id).map((o) => o.id);
  const deliveries = (db.shipments || []).filter(
    (s) => s.customerId === user.id || orderIds.includes(s.orderId)
  );
  return NextResponse.json({ deliveries });
});
