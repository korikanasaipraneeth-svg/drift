import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requirePermission } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";

export const GET = withApiHandler(async (request) => {
  requirePermission("orders:read");
  const db = ensureSeeded();
  const { searchParams } = new URL(request.url);
  const minAgeMinutes = Math.max(0, Number(searchParams.get("minAgeMinutes") || 60));
  const cutoff = Date.now() - minAgeMinutes * 60 * 1000;

  const abandoned = Object.entries(db.carts || {})
    .filter(([, cart]) => {
      if (!cart || !Array.isArray(cart.items) || cart.items.length === 0) return false;
      const updated = cart.updatedAt ? new Date(cart.updatedAt).getTime() : 0;
      return updated === 0 || updated <= cutoff;
    })
    .map(([cartKey, cart]) => {
      const userId = cartKey.startsWith("user:") ? cartKey.slice(5) : null;
      const user = userId ? (db.users || []).find((u) => u.id === userId) : null;
      return {
        cartKey,
        customerId: userId || "guest",
        customerName: user?.name || "Guest Shopper",
        customerEmail: user?.email || null,
        itemCount: cart.items.reduce((sum, i) => sum + Number(i.quantity || 1), 0),
        items: cart.items,
        updatedAt: cart.updatedAt || null,
        recoverySentAt: cart.recoverySentAt || null,
      };
    });

  return NextResponse.json({ abandonedCarts: abandoned });
});

export const POST = withApiHandler(async (request) => {
  const admin = requirePermission("orders:write");
  const { cartKey } = await request.json();
  if (!cartKey) throw new AppError("cartKey is required", 400, "VALIDATION_ERROR");

  const db = ensureSeeded();
  const cart = db.carts?.[cartKey];
  if (!cart || !Array.isArray(cart.items) || cart.items.length === 0) {
    throw new AppError("Abandoned cart not found or empty", 404, "NOT_FOUND");
  }

  const now = new Date().toISOString();
  cart.recoverySentAt = now;

  if (!Array.isArray(db.notifications)) db.notifications = [];
  if (cartKey.startsWith("user:")) {
    const userId = cartKey.slice(5);
    db.notifications.unshift({
      id: `notif-${Date.now()}`,
      userId,
      type: "abandoned_cart_recovery",
      title: "Your DRIFT bag is waiting",
      message: `You left ${cart.items.length} item(s) in your bag. Complete your order before stock runs out.`,
      read: false,
      createdAt: now,
    });
  }

  if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
  db.auditLogs.unshift({
    id: `aud-${Date.now()}`,
    actorId: admin.id,
    action: "abandoned_cart_recovery_triggered",
    target: cartKey,
    createdAt: now,
  });

  writeDb(db);
  return NextResponse.json({ ok: true, cartKey, recoverySentAt: now });
});
