import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { verifySessionToken } from "@backend/lib/auth";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";

const CART_COOKIE = "cw_cart_id";

function getSessionUser() {
  const token = cookies().get("cw_session")?.value;
  return token ? verifySessionToken(token) : null;
}

export const POST = withApiHandler(async (request) => {
  const db = ensureSeeded();
  if (!db.carts) db.carts = {};
  const user = getSessionUser();
  const guestId = cookies().get(CART_COOKIE)?.value;
  const cartKey = user ? `user:${user.id}` : guestId ? `guest:${guestId}` : null;
  const cart = (cartKey && db.carts[cartKey]) || { items: [] };

  if (!cart.items || cart.items.length === 0) {
    throw new AppError("Your cart is empty", 400, "EMPTY_CART");
  }

  const body = await request.json();
  const {
    customerInfo,
    deliveryAddress,
    billingAddress,
    deliveryMethod = "standard",
    pickupLocation,
    preferredDeliveryDate,
    notes,
    paymentMethod = "card",
    simulatePayment = "success",
  } = body;

  if (!customerInfo?.name || !customerInfo?.email) {
    throw new AppError("Customer name and email are required", 400, "VALIDATION_ERROR");
  }
  if (deliveryMethod !== "pickup" && (!deliveryAddress?.line1 || !deliveryAddress?.city || !deliveryAddress?.postalCode)) {
    throw new AppError("Complete delivery address is required", 400, "VALIDATION_ERROR");
  }

  // Server-side price & stock verification
  let subtotal = 0;
  const orderItems = [];
  for (const item of cart.items) {
    const product = (db.products || []).find((p) => p.id === item.productId && p.published !== false);
    if (!product) throw new AppError("A product in your cart is no longer available", 400, "PRODUCT_UNAVAILABLE");
    const available = Math.max(0, (product.stockQty || 0) - (product.reservedQty || 0));
    if (available < item.quantity) {
      throw new AppError(`Insufficient stock for ${product.name}`, 400, "INSUFFICIENT_STOCK");
    }
    const unitPrice =
      product.salePrice && product.salePrice < product.regularPrice
        ? Number(product.salePrice)
        : Number(product.regularPrice);
    const lineTotal = Number((unitPrice * item.quantity).toFixed(2));
    subtotal += lineTotal;
    orderItems.push({
      productId: product.id,
      name: product.name,
      sku: product.sku,
      variant: item.variant || {},
      quantity: item.quantity,
      unitPrice,
      lineTotal,
    });
  }

  subtotal = Number(subtotal.toFixed(2));
  let discount = 0;
  if (cart.couponCode) {
    const coupon = (db.coupons || []).find(
      (c) => c.code.toUpperCase() === cart.couponCode.toUpperCase() && c.status !== "inactive"
    );
    if (coupon) {
      discount =
        coupon.type === "percent"
          ? Number(((subtotal * Number(coupon.value || 0)) / 100).toFixed(2))
          : Math.min(subtotal, Number(coupon.value || 0));
    }
  }

  const taxable = Math.max(0, subtotal - discount);
  const tax = Number((taxable * 0.085).toFixed(2));
  const shipping =
    deliveryMethod === "express" ? 18 : deliveryMethod === "pickup" ? 0 : subtotal >= 150 ? 0 : 10;
  const total = Number((taxable + tax + shipping).toFixed(2));

  // Sandbox payment verification
  if (simulatePayment === "fail") {
    const failedPayment = {
      id: `pay-${Date.now()}`,
      reference: `TXN-${Date.now().toString().slice(-6)}`,
      customerId: user ? user.id : "guest",
      amount: total,
      currency: "USD",
      method: paymentMethod,
      status: "failed",
      createdAt: new Date().toISOString(),
    };
    db.payments.unshift(failedPayment);
    writeDb(db);
    throw new AppError("Payment authorization failed. Please retry or use another method.", 402, "PAYMENT_FAILED");
  }

  const now = new Date().toISOString();
  const orderId = `ord-${Date.now()}`;
  const orderRef = `SO-${new Date().getFullYear()}-${String((db.orders?.length || 0) + 101).padStart(4, "0")}`;

  // Deduct stock
  for (const oi of orderItems) {
    const p = db.products.find((pr) => pr.id === oi.productId);
    if (p) p.stockQty = Math.max(0, (p.stockQty || 0) - oi.quantity);
  }

  const order = {
    id: orderId,
    reference: orderRef,
    customerId: user ? user.id : "guest",
    customerName: customerInfo.name,
    customerEmail: customerInfo.email,
    customerPhone: customerInfo.phone || "",
    items: orderItems,
    subtotal,
    discount,
    tax,
    shipping,
    total,
    status: "confirmed",
    paymentStatus: "paid",
    deliveryStatus: "preparing",
    deliveryMethod,
    pickupLocation: pickupLocation || null,
    preferredDeliveryDate: preferredDeliveryDate || null,
    deliveryAddress: deliveryMethod === "pickup" ? null : deliveryAddress,
    billingAddress: billingAddress || deliveryAddress || null,
    notes: notes || "",
    createdAt: now,
  };

  db.orders.unshift(order);

  const invoice = {
    id: `inv-${Date.now()}`,
    number: `INV-${new Date().getFullYear()}-${String((db.invoices?.length || 0) + 101).padStart(4, "0")}`,
    orderId,
    orderReference: orderRef,
    customerId: user ? user.id : "guest",
    date: now,
    dueDate: now,
    total,
    amountPaid: total,
    outstanding: 0,
    status: "paid",
  };
  if (!db.invoices) db.invoices = [];
  db.invoices.unshift(invoice);

  const payment = {
    id: `pay-${Date.now()}`,
    reference: `TXN-${Date.now().toString().slice(-6)}`,
    orderId,
    orderReference: orderRef,
    customerId: user ? user.id : "guest",
    amount: total,
    currency: "USD",
    method: paymentMethod,
    status: "paid",
    createdAt: now,
  };
  db.payments.unshift(payment);

  const shipment = {
    id: `shp-${Date.now()}`,
    reference: `DEL-${Date.now().toString().slice(-5)}`,
    orderId,
    orderReference: orderRef,
    customerId: user ? user.id : "guest",
    carrier: deliveryMethod === "express" ? "DHL Express" : deliveryMethod === "pickup" ? "Store Pickup" : "UPS Ground",
    trackingNumber: `1Z999AA1${String(Date.now()).slice(-8)}`,
    status: "preparing",
    expectedDelivery: new Date(Date.now() + (deliveryMethod === "express" ? 2 : 5) * 86400000).toISOString(),
    createdAt: now,
  };
  db.shipments.unshift(shipment);

  // Clear cart
  if (cartKey) {
    db.carts[cartKey] = { items: [], savedForLater: [], deliveryMethod: "standard" };
  }

  writeDb(db);

  return NextResponse.json({ order, invoice, payment, shipment }, { status: 201 });
});
