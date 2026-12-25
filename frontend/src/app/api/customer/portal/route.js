import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";

export const GET = withApiHandler(async () => {
  const user = requireAuth();
  const db = ensureSeeded();

  const profile = db.users.find((u) => u.id === user.id);
  const orders = db.orders.filter((o) => o.customerId === user.id);
  const wishlistIds = db.wishlists[user.id] || [];
  const wishlist = db.products.filter((p) => wishlistIds.includes(p.id));
  const addresses = db.addresses[user.id] || [];
  const payments = db.payments.filter((p) => p.customerId === user.id);
  const orderIds = orders.map((o) => o.id);
  const shipments = db.shipments.filter((s) => orderIds.includes(s.orderId));
  const returns = db.returns.filter((r) => r.customerId === user.id);
  const refunds = db.refunds.filter((rf) => rf.customerId === user.id);
  const reviews = db.reviews.filter((rv) => rv.customerId === user.id);
  const notifications = db.notifications.filter((n) => n.userId === user.id);
  const recommendedProducts = db.products.filter((p) => p.published && p.featured).slice(0, 4);

  return NextResponse.json({
    profile: profile ? { id: profile.id, name: profile.name, email: profile.email, phone: profile.phone || "" } : user,
    orders,
    wishlist,
    addresses,
    payments,
    shipments,
    returns,
    refunds,
    reviews,
    notifications,
    recommendedProducts,
  });
});

export const POST = withApiHandler(async (request) => {
  const user = requireAuth();
  const db = ensureSeeded();
  const body = await request.json();
  const { action } = body;

  if (action === "toggle_wishlist") {
    const list = db.wishlists[user.id] || [];
    const idx = list.indexOf(body.productId);
    if (idx === -1) list.push(body.productId);
    else list.splice(idx, 1);
    db.wishlists[user.id] = list;
    writeDb(db);
    return NextResponse.json({ wishlistIds: list });
  }

  if (action === "add_address") {
    const list = db.addresses[user.id] || [];
    const addr = {
      id: `addr-${Date.now()}`,
      label: body.label || "Home",
      line1: body.line1,
      city: body.city,
      state: body.state || "",
      postalCode: body.postalCode,
      country: body.country || "US",
      isDefault: Boolean(body.isDefault),
      isBilling: Boolean(body.isBilling),
    };
    list.push(addr);
    db.addresses[user.id] = list;
    writeDb(db);
    return NextResponse.json({ address: addr }, { status: 201 });
  }

  if (action === "delete_address") {
    const list = db.addresses[user.id] || [];
    db.addresses[user.id] = list.filter((a) => a.id !== body.addressId);
    writeDb(db);
    return NextResponse.json({ deleted: true });
  }

  if (action === "request_return") {
    const order = db.orders.find((o) => o.id === body.orderId && o.customerId === user.id);
    if (!order) throw new AppError("Order not found.", 404);
    const ret = {
      id: `RET-${Date.now()}`,
      orderId: order.id,
      customerId: user.id,
      productId: body.productId || order.items[0]?.productId,
      productName: body.productName || order.items[0]?.name || "Item",
      reason: body.reason || "Customer requested return",
      status: "requested",
      refundAmount: Number(body.refundAmount || order.total),
      createdAt: new Date().toISOString(),
    };
    db.returns.unshift(ret);
    db.refunds.unshift({
      id: `REF-${Date.now()}`,
      returnId: ret.id,
      orderId: order.id,
      customerId: user.id,
      amount: ret.refundAmount,
      status: "pending",
      method: "Original Payment Method",
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
    return NextResponse.json({ returnRequest: ret }, { status: 201 });
  }

  if (action === "submit_review") {
    const review = {
      id: `REV-${Date.now()}`,
      productId: body.productId,
      productName: body.productName,
      customerId: user.id,
      customerName: user.name,
      rating: Number(body.rating || 5),
      comment: body.comment || "",
      status: "published",
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(review);
    writeDb(db);
    return NextResponse.json({ review }, { status: 201 });
  }

  if (action === "update_profile") {
    const u = db.users.find((x) => x.id === user.id);
    if (u) {
      if (body.name) u.name = body.name;
      if (body.phone !== undefined) u.phone = body.phone;
      writeDb(db);
    }
    return NextResponse.json({ updated: true });
  }

  throw new AppError("Unsupported customer action.", 400);
});
