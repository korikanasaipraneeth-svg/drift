import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { evaluateCustomerPromotions } from "@backend/services/loyalty-retention.service";

export const GET = withApiHandler(async () => {
  const user = requireAuth();
  const db = ensureSeeded();
  const promotions = evaluateCustomerPromotions(db, user);
  return NextResponse.json({ promotions });
});
