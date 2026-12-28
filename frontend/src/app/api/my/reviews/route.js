import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";

export const GET = withApiHandler(async () => {
  const user = requireAuth();
  const db = ensureSeeded();
  const reviews = (db.reviews || []).filter((r) => r.customerId === user.id);
  return NextResponse.json({ reviews });
});

export const POST = withApiHandler(async (request) => {
  const user = requireAuth();
  const db = ensureSeeded();
  const body = await request.json();
  if (!body.productId || !body.rating || !body.comment) {
    throw new AppError("Product, rating, and comment are required", 400, "VALIDATION_ERROR");
  }
  const product = (db.products || []).find((p) => p.id === body.productId);
  if (!product) throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");

  const existing = (db.reviews || []).find(
    (r) => r.productId === product.id && r.customerId === user.id
  );
  if (existing) {
    throw new AppError("You have already reviewed this product", 409, "DUPLICATE_REVIEW");
  }

  const hasVerifiedPurchase = (db.orders || []).some(
    (o) =>
      o.customerId === user.id &&
      o.status !== "cancelled" &&
      (o.items || []).some((i) => i.productId === product.id)
  );

  const review = {
    id: `rev-${Date.now()}`,
    productId: product.id,
    productName: product.name,
    customerId: user.id,
    customerName: user.name,
    rating: Math.min(5, Math.max(1, Number(body.rating))),
    comment: String(body.comment).trim(),
    isVerified: hasVerifiedPurchase,
    status: "published",
    createdAt: new Date().toISOString(),
  };
  if (!db.reviews) db.reviews = [];
  db.reviews.unshift(review);
  writeDb(db);
  return NextResponse.json({ review }, { status: 201 });
});

export const DELETE = withApiHandler(async (request) => {
  const user = requireAuth();
  const db = ensureSeeded();
  const { searchParams } = new URL(request.url);
  const reviewId = searchParams.get("id");
  const idx = (db.reviews || []).findIndex((r) => r.id === reviewId && r.customerId === user.id);
  if (idx === -1) throw new AppError("Review not found", 404, "REVIEW_NOT_FOUND");
  db.reviews.splice(idx, 1);
  writeDb(db);
  return NextResponse.json({ deleted: true });
});
