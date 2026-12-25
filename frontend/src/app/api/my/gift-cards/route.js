import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";

export const GET = withApiHandler(async () => {
  const user = requireAuth();
  const db = ensureSeeded();
  const giftCards = (db.giftCards || [])
    .filter((g) => g.ownerId === user.id || g.redeemedBy === user.id)
    .map((g) => ({
      id: g.id,
      maskedCode: `****-${g.code.slice(-4)}`,
      balance: g.balance,
      status: g.status,
      expiresAt: g.expiresAt || null,
    }));
  return NextResponse.json({ giftCards });
});

export const POST = withApiHandler(async (request) => {
  const user = requireAuth();
  const db = ensureSeeded();
  const { code } = await request.json();
  if (!code) throw new AppError("Gift card code is required", 400, "VALIDATION_ERROR");

  const gc = (db.giftCards || []).find(
    (g) => g.code.toUpperCase() === code.trim().toUpperCase() && g.status === "active"
  );
  if (!gc) throw new AppError("Invalid or already redeemed gift card", 400, "INVALID_GIFT_CARD");

  gc.redeemedBy = user.id;
  if (!db.ewallets) db.ewallets = {};
  if (!db.ewallets[user.id]) db.ewallets[user.id] = { balance: 0, currency: "USD", transactions: [] };
  db.ewallets[user.id].balance = Number((db.ewallets[user.id].balance + Number(gc.balance)).toFixed(2));
  db.ewallets[user.id].transactions.unshift({
    id: `wt-${Date.now()}`,
    type: "credit",
    amount: Number(gc.balance),
    description: `Gift card redeemed (****-${gc.code.slice(-4)})`,
    createdAt: new Date().toISOString(),
  });
  gc.balance = 0;
  gc.status = "redeemed";
  writeDb(db);

  return NextResponse.json({ wallet: db.ewallets[user.id] });
});
