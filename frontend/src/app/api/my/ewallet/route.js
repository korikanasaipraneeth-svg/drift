import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";
import {
  getLoyaltySummary,
  redeemLoyaltyReward,
} from "@backend/services/loyalty-retention.service";

export const GET = withApiHandler(async () => {
  const user = requireAuth();
  const db = ensureSeeded();
  const wallet = (db.ewallets && db.ewallets[user.id]) || {
    balance: 0,
    currency: "USD",
    transactions: [],
  };
  const loyalty = getLoyaltySummary(db, user.id);
  return NextResponse.json({ wallet, loyalty });
});

export const POST = withApiHandler(async (request) => {
  const user = requireAuth();
  const db = ensureSeeded();
  const { rewardId } = await request.json();
  if (!rewardId) {
    throw new AppError("rewardId is required", 400, "VALIDATION_ERROR");
  }

  try {
    const result = redeemLoyaltyReward(db, { userId: user.id, rewardId });
    writeDb(db);
    return NextResponse.json({
      message: "Reward redeemed successfully",
      ...result,
      loyalty: getLoyaltySummary(db, user.id),
    });
  } catch (err) {
    throw new AppError(err.message || "Unable to redeem reward", 400, "REDEEM_FAILED");
  }
});
