import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";

export const GET = withApiHandler(async () => {
  const user = requireAuth();
  const db = ensureSeeded();
  const wallet = (db.ewallets && db.ewallets[user.id]) || {
    balance: 0,
    currency: "USD",
    transactions: [],
  };
  return NextResponse.json({ wallet });
});
