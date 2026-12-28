import crypto from "crypto";

export function ensureLoyaltyCollections(db) {
  if (!Array.isArray(db.loyaltyRewards) || db.loyaltyRewards.length === 0) {
    db.loyaltyRewards = [
      {
        id: "rew-100",
        title: "$10 Atelier Credit",
        pointsRequired: 100,
        rewardType: "credit",
        rewardValue: 10,
        isActive: true,
      },
      {
        id: "rew-500",
        title: "$60 Private Client Voucher",
        pointsRequired: 500,
        rewardType: "voucher",
        rewardValue: 60,
        isActive: true,
      },
      {
        id: "rew-1000",
        title: "$150 Bespoke Tier Credit",
        pointsRequired: 1000,
        rewardType: "credit",
        rewardValue: 150,
        isActive: true,
      },
    ];
  }
  if (!Array.isArray(db.loyaltyTransactions)) db.loyaltyTransactions = [];
  if (!Array.isArray(db.loyaltyRedemptions)) db.loyaltyRedemptions = [];
  if (!Array.isArray(db.reviewRequests)) db.reviewRequests = [];
  if (!Array.isArray(db.emailTemplates)) {
    db.emailTemplates = [
      { id: "tpl-order-confirm", key: "order_confirmation", subject: "Your DRIFT Order {{orderReference}} is Confirmed", type: "transactional" },
      { id: "tpl-abandoned-cart", key: "abandoned_cart", subject: "You left pieces in your DRIFT bag", type: "marketing" },
      { id: "tpl-review-request", key: "review_request", subject: "Share your thoughts on {{productName}}", type: "marketing" },
    ];
  }
  return db;
}

export function getLoyaltySummary(db, userId) {
  ensureLoyaltyCollections(db);
  const user = (db.users || []).find((u) => u.id === userId);
  const txs = (db.loyaltyTransactions || []).filter((t) => t.userId === userId);

  const totalEarned = txs
    .filter((t) => t.type === "earn" && t.status !== "expired")
    .reduce((s, t) => s + Number(t.points || 0), 0);
  const totalRedeemed = txs
    .filter((t) => t.type === "redeem")
    .reduce((s, t) => s + Math.abs(Number(t.points || 0)), 0);
  const expiredPoints = txs
    .filter((t) => t.status === "expired")
    .reduce((s, t) => s + Number(t.points || 0), 0);

  const availablePoints = Math.max(0, Number(user?.loyaltyPoints ?? totalEarned - totalRedeemed));

  const rewards = (db.loyaltyRewards || [])
    .filter((r) => r.isActive !== false)
    .sort((a, b) => a.pointsRequired - b.pointsRequired)
    .map((r) => ({
      ...r,
      redeemable: availablePoints >= r.pointsRequired,
      pointsRemaining: Math.max(0, r.pointsRequired - availablePoints),
    }));

  const nextMilestone = rewards.find((r) => !r.redeemable) || null;

  return {
    availablePoints,
    totalEarned,
    totalRedeemed,
    expiredPoints,
    tier: user?.tier || "standard",
    nextMilestone,
    pointsToNextMilestone: nextMilestone ? nextMilestone.pointsRemaining : 0,
    rewards,
    transactions: txs.slice(0, 30),
  };
}

export function awardLoyaltyPoints(db, { userId, orderId, amount, reason = "Order purchase" }) {
  ensureLoyaltyCollections(db);
  const duplicate = (db.loyaltyTransactions || []).find(
    (t) => t.userId === userId && t.orderId === orderId && t.type === "earn"
  );
  if (duplicate) return duplicate;

  const points = Math.max(0, Math.floor(Number(amount || 0)));
  if (points <= 0) return null;

  const tx = {
    id: `ltx-${Date.now()}`,
    userId,
    orderId,
    type: "earn",
    points,
    description: reason,
    status: "credited",
    expiresAt: new Date(Date.now() + 365 * 86400000).toISOString(),
    createdAt: new Date().toISOString(),
  };
  db.loyaltyTransactions.unshift(tx);

  const user = (db.users || []).find((u) => u.id === userId);
  if (user) {
    user.loyaltyPoints = Number(user.loyaltyPoints || 0) + points;
  }
  return tx;
}

export function redeemLoyaltyReward(db, { userId, rewardId }) {
  ensureLoyaltyCollections(db);
  const reward = (db.loyaltyRewards || []).find((r) => r.id === rewardId && r.isActive !== false);
  if (!reward) {
    throw new Error("Reward not found or inactive");
  }
  const summary = getLoyaltySummary(db, userId);
  if (summary.availablePoints < reward.pointsRequired) {
    throw new Error(`Insufficient points. Need ${reward.pointsRequired} points.`);
  }

  const tx = {
    id: `ltx-${Date.now()}`,
    userId,
    orderId: null,
    type: "redeem",
    points: -reward.pointsRequired,
    description: `Redeemed: ${reward.title}`,
    status: "completed",
    createdAt: new Date().toISOString(),
  };
  db.loyaltyTransactions.unshift(tx);

  const user = (db.users || []).find((u) => u.id === userId);
  if (user) {
    user.loyaltyPoints = Math.max(0, Number(user.loyaltyPoints || 0) - reward.pointsRequired);
  }

  const redemption = {
    id: `lred-${Date.now()}`,
    userId,
    rewardId: reward.id,
    rewardTitle: reward.title,
    pointsSpent: reward.pointsRequired,
    rewardValue: reward.rewardValue,
    createdAt: new Date().toISOString(),
  };
  db.loyaltyRedemptions.unshift(redemption);

  if (!db.ewallets) db.ewallets = {};
  if (!db.ewallets[userId]) db.ewallets[userId] = { balance: 0, currency: "USD", transactions: [] };
  db.ewallets[userId].balance = Number((db.ewallets[userId].balance + Number(reward.rewardValue || 0)).toFixed(2));
  db.ewallets[userId].transactions.unshift({
    id: `wt-${Date.now()}`,
    type: "credit",
    amount: Number(reward.rewardValue || 0),
    description: `Loyalty reward: ${reward.title}`,
    createdAt: new Date().toISOString(),
  });

  return { redemption, tx };
}

export function generateGiftCardCode() {
  const seg = () => crypto.randomBytes(2).toString("hex").toUpperCase();
  return `DRIFT-${seg()}-${seg()}-${seg()}`;
}

export function evaluateCustomerPromotions(db, user) {
  const now = Date.now();
  const orders = user ? (db.orders || []).filter((o) => o.customerId === user.id) : [];
  const totalSpent = orders.reduce((s, o) => s + Number(o.total || 0), 0);

  return (db.promotions || [])
    .filter((p) => {
      if (p.isActive === false) return false;
      if (p.startsAt && new Date(p.startsAt).getTime() > now) return false;
      if (p.endsAt && new Date(p.endsAt).getTime() < now) return false;
      if (p.customerId && p.customerId !== user?.id) return false;
      if (p.minOrderCount && orders.length < p.minOrderCount) return false;
      if (p.minLifetimeSpend && totalSpent < p.minLifetimeSpend) return false;
      return true;
    })
    .map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      discountPct: p.discountPct,
      endsAt: p.endsAt || null,
    }));
}
