import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { verifySessionToken } from "@backend/lib/auth";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";
import { resolveEffectivePrice } from "@backend/services/pricing.service";
import { ensurePortalCollections, resolveStore } from "@backend/services/portal.service";
import {
  ensureCheckoutCollections,
  validateCheckoutAddress,
  getAvailableDeliveryDates,
  validateCustomFields,
  checkInvoiceEligibility,
  calculateShippingCost,
  calculateOrderTax,
  validateOrderQuantities,
} from "@backend/services/checkout.service";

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
  ensurePortalCollections(db);
  ensureCheckoutCollections(db);
  const store = resolveStore(db, body.storeCode || "default");
  const policy = store.guestCheckoutPolicy || "optional";

  if (policy === "disabled" && !user) {
    throw new AppError("Please sign in to complete checkout", 401, "AUTH_REQUIRED");
  }

  const {
    customerInfo,
    deliveryAddress,
    billingAddress,
    deliveryMethod = "standard",
    pickupLocation,
    preferredDeliveryDate,
    customFields: submittedCustomFields = {},
    notes,
    paymentMethod = "card",
    simulatePayment = "success",
    idempotencyKey: bodyIdempotencyKey,
  } = body;

  const idempotencyKey = bodyIdempotencyKey || request.headers.get("x-idempotency-key");
  if (idempotencyKey) {
    const existingOrder = (db.orders || []).find((o) => o.idempotencyKey === idempotencyKey);
    if (existingOrder) {
      return NextResponse.json({ order: existingOrder, duplicate: true }, { status: 200 });
    }
  }

  if (!customerInfo?.name || !customerInfo?.email) {
    throw new AppError("Customer name and email are required", 400, "VALIDATION_ERROR");
  }

  const addrErrors = validateCheckoutAddress(deliveryAddress, deliveryMethod);
  if (addrErrors.length > 0) {
    throw new AppError(addrErrors[0], 400, "VALIDATION_ERROR");
  }

  if (deliveryMethod === "pickup") {
    const validPickup = (db.pickupLocations || []).find(
      (p) => (p.id === pickupLocation || p.code === pickupLocation) && p.isActive !== false
    );
    if (!validPickup) {
      throw new AppError("Please select a valid pickup location", 400, "INVALID_PICKUP_LOCATION");
    }
  }

  if (preferredDeliveryDate) {
    const availableDates = getAvailableDeliveryDates(db, { deliveryMethod });
    const match = availableDates.find((d) => d.date === preferredDeliveryDate && d.available);
    if (!match) {
      throw new AppError("Selected delivery date is not available", 400, "INVALID_DELIVERY_DATE");
    }
  }

  const { errors: cfErrors } = validateCustomFields(db, submittedCustomFields);
  if (cfErrors.length > 0) {
    throw new AppError(cfErrors[0], 400, "VALIDATION_ERROR");
  }

  const moqErrors = validateOrderQuantities(cart.items, db.products || []);
  if (moqErrors.length > 0) {
    throw new AppError(moqErrors[0], 400, "MOQ_VIOLATION");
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
    const pricing = resolveEffectivePrice({
      product,
      quantity: item.quantity,
      user,
      storeCode: store.code,
      db,
    });
    const unitPrice = pricing.unitPrice;
    const lineTotal = pricing.lineTotal;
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
  let appliedCouponRecord = null;
  if (cart.couponCode) {
    const coupon = (db.coupons || []).find(
      (c) => c.code.toUpperCase() === cart.couponCode.toUpperCase() && c.status !== "inactive"
    );
    if (coupon) {
      const notExpired = !coupon.expiresAt || new Date(coupon.expiresAt).getTime() > Date.now();
      const meetsMin = !coupon.minPurchase || subtotal >= Number(coupon.minPurchase);
      const underLimit = !coupon.maxUses || Number(coupon.usedCount || 0) < Number(coupon.maxUses);
      if (notExpired && meetsMin && underLimit) {
        discount =
          coupon.type === "percent"
            ? Number(((subtotal * Number(coupon.value || 0)) / 100).toFixed(2))
            : Math.min(subtotal, Number(coupon.value || 0));
        appliedCouponRecord = coupon;
      }
    }
  }

  let giftCardApplied = 0;
  let appliedGiftCardRecord = null;
  if (cart.giftCardCode) {
    const gc = (db.giftCards || []).find(
      (g) => g.code.toUpperCase() === cart.giftCardCode.toUpperCase() && g.status === "active" && Number(g.balance) > 0
    );
    if (gc) {
      const afterDiscount = Math.max(0, subtotal - discount);
      giftCardApplied = Number(Math.min(afterDiscount, Number(gc.balance)).toFixed(2));
      appliedGiftCardRecord = gc;
    }
  }

  const taxable = Math.max(0, subtotal - discount);
  const shippingCalc = calculateShippingCost(db, { deliveryMethod, subtotal });
  const shipping = shippingCalc.shippingCost;
  const taxCalc = calculateOrderTax(db, {
    taxableAmount: taxable,
    shippingCost: shipping,
    country: deliveryAddress?.country || "US",
    state: deliveryAddress?.state || "",
  });
  const tax = taxCalc.totalTax;

  if (paymentMethod === "invoice") {
    const eligibility = checkInvoiceEligibility(db, user, taxable + shipping + tax);
    if (!eligibility.eligible) {
      throw new AppError(eligibility.reason || "Not eligible for Pay on Invoice", 403, "INVOICE_NOT_ELIGIBLE");
    }
  }
  const total = Number(Math.max(0, taxable + tax + shipping - giftCardApplied).toFixed(2));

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

  // Deduct stock and record stock movements
  if (!Array.isArray(db.stockMovements)) db.stockMovements = [];
  for (const oi of orderItems) {
    const p = db.products.find((pr) => pr.id === oi.productId);
    if (p) {
      p.stockQty = Math.max(0, (p.stockQty || 0) - oi.quantity);
      db.stockMovements.unshift({
        id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        productId: p.id,
        sku: p.sku,
        type: "sale_deduction",
        quantity: -oi.quantity,
        reference: orderRef,
        createdAt: now,
      });
    }
  }

  if (appliedCouponRecord) {
    appliedCouponRecord.usedCount = Number(appliedCouponRecord.usedCount || 0) + 1;
  }
  if (appliedGiftCardRecord && giftCardApplied > 0) {
    appliedGiftCardRecord.balance = Number((Number(appliedGiftCardRecord.balance) - giftCardApplied).toFixed(2));
    if (appliedGiftCardRecord.balance <= 0) {
      appliedGiftCardRecord.status = "redeemed";
    }
  }

  const order = {
    id: orderId,
    reference: orderRef,
    idempotencyKey: idempotencyKey || null,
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
