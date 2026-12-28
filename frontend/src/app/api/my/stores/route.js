import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { ensurePortalCollections } from "@backend/services/portal.service";

export const GET = withApiHandler(async () => {
  const user = requireAuth();
  const db = ensurePortalCollections(ensureSeeded());
  const orders = (db.orders || []).filter((o) => o.customerId === user.id);

  const stores = (db.stores || [])
    .filter((s) => s.isActive !== false)
    .map((s) => ({
      id: s.id,
      code: s.code,
      name: s.name,
      currency: s.currency,
      guestCheckoutPolicy: s.guestCheckoutPolicy,
      sharedCustomerAuth: s.sharedCustomerAuth !== false,
      orderCount: orders.filter((o) => (o.storeCode || "default") === s.code).length,
    }));

  return NextResponse.json({
    sharedIdentity: {
      userId: user.id,
      email: user.email,
      name: user.name,
    },
    stores,
  });
});
