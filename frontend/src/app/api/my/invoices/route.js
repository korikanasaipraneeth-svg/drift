import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";

export const GET = withApiHandler(async () => {
  const user = requireAuth();
  const db = ensureSeeded();
  const invoices = (db.invoices || []).filter((inv) => inv.customerId === user.id);
  return NextResponse.json({ invoices });
});
