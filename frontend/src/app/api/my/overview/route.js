import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { ensurePortalCollections, resolveStore } from "@backend/services/portal.service";

export const GET = withApiHandler(async (request) => {
  const user = requireAuth();
  const db = ensurePortalCollections(ensureSeeded());
  const { searchParams } = new URL(request.url);
  const storeCode = searchParams.get("store") || "default";
  const store = resolveStore(db, storeCode);

  const profile = (db.users || []).find((u) => u.id === user.id);
  const orders = (db.orders || []).filter((o) => o.customerId === user.id);
  const payments = (db.payments || []).filter((p) => p.customerId === user.id);
  const orderIds = orders.map((o) => o.id);
  const deliveries = (db.shipments || []).filter(
    (s) => s.customerId === user.id || orderIds.includes(s.orderId)
  );
  const invoices = (db.invoices || []).filter((inv) => inv.customerId === user.id);
  const addresses = (db.addresses && db.addresses[user.id]) || [];
  const wishlistIds = (db.wishlists && db.wishlists[user.id]) || [];
  const returns = (db.returns || []).filter((r) => r.customerId === user.id);
  const supportTickets = (db.supportTickets || []).filter((t) => t.customerId === user.id);
  const ewallet = (db.ewallets && db.ewallets[user.id]) || { balance: 0 };
  const activity = (db.securityAuditLogs || [])
    .filter((log) => log.userId === user.id)
    .slice(0, 6);

  return NextResponse.json({
    profile: profile
      ? {
          id: profile.id,
          name: profile.name,
          email: profile.email,
          phone: profile.phone || "",
          tier: profile.tier || "standard",
          loyaltyPoints: profile.loyaltyPoints ?? 0,
        }
      : user,
    storeConfig: {
      code: store.code,
      name: store.name,
      currency: store.currency || "USD",
    },
    stats: {
      totalOrders: orders.length,
      pendingPayments: payments.filter((p) => p.status === "pending" || p.status === "failed").length,
      completedPayments: payments.filter((p) => p.status === "paid" || p.status === "completed").length,
      activeDeliveries: deliveries.filter((d) => d.status !== "delivered").length,
      deliveredOrders: deliveries.filter((d) => d.status === "delivered").length,
      savedAddresses: addresses.length,
      wishlistCount: wishlistIds.length,
      openTickets: supportTickets.filter((t) => t.status !== "closed").length,
      openReturns: returns.filter((r) => r.status !== "completed").length,
      loyaltyBalance: Number(profile?.loyaltyPoints ?? ewallet.balance ?? 0),
    },
    recentOrders: orders.slice(0, 5),
    recentInvoices: invoices.slice(0, 5),
    recentDeliveries: deliveries.slice(0, 5),
    activeDeliveries: deliveries.slice(0, 4),
    accountActivity: activity,
    addresses: addresses.slice(0, 3),
  });
});
