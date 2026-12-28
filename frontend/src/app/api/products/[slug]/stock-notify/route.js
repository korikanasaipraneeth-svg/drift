import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { getSessionUser } from "@backend/lib/auth";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";
import { ensureDiscoveryCollections } from "@backend/services/discovery.service";

export const GET = withApiHandler(async (_request, { params }) => {
  const user = requireAuth();
  const db = ensureDiscoveryCollections(ensureSeeded());
  const product = (db.products || []).find(
    (p) => p.slug === params.slug || p.id === params.slug
  );
  if (!product) {
    throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
  }

  const subscriptions = (db.backInStockSubscriptions || []).filter(
    (s) => s.productId === product.id && s.userId === user.id
  );
  return NextResponse.json({ subscriptions });
});

export const POST = withApiHandler(async (request, { params }) => {
  const user = getSessionUser();
  const db = ensureDiscoveryCollections(ensureSeeded());
  const product = (db.products || []).find(
    (p) => (p.slug === params.slug || p.id === params.slug) && p.published !== false
  );
  if (!product) {
    throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
  }

  const body = await request.json();
  const email = String(user?.email || body.email || "").trim().toLowerCase();
  const variant = body.variant || {};

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError("Valid email address is required", 400, "VALIDATION_ERROR");
  }

  const available = Math.max(0, (product.stockQty || 0) - (product.reservedQty || 0));
  if (available > 0) {
    throw new AppError("This product is currently in stock", 400, "ALREADY_IN_STOCK");
  }

  const duplicate = (db.backInStockSubscriptions || []).find(
    (s) =>
      s.productId === product.id &&
      s.email === email &&
      s.status === "active" &&
      JSON.stringify(s.variant || {}) === JSON.stringify(variant)
  );
  if (duplicate) {
    return NextResponse.json({ subscription: duplicate, duplicate: true });
  }

  const subscription = {
    id: `bis-${Date.now()}`,
    productId: product.id,
    productName: product.name,
    userId: user?.id || null,
    email,
    variant,
    status: "active",
    attempts: 0,
    createdAt: new Date().toISOString(),
  };

  db.backInStockSubscriptions.unshift(subscription);
  writeDb(db);

  return NextResponse.json({ subscription }, { status: 201 });
});

export const DELETE = withApiHandler(async (request, { params }) => {
  const user = requireAuth();
  const db = ensureDiscoveryCollections(ensureSeeded());
  const { searchParams } = new URL(request.url);
  const subscriptionId = searchParams.get("subscriptionId");

  const sub = (db.backInStockSubscriptions || []).find(
    (s) =>
      s.id === subscriptionId &&
      (s.productId === params.slug || s.userId === user.id) &&
      s.userId === user.id
  );
  if (!sub) {
    throw new AppError("Subscription not found", 404, "SUBSCRIPTION_NOT_FOUND");
  }

  sub.status = "cancelled";
  sub.cancelledAt = new Date().toISOString();
  writeDb(db);

  return NextResponse.json({ subscription: sub });
});
