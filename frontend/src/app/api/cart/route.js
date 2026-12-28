import crypto from "crypto";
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

function getCartKey() {
  const user = getSessionUser();
  if (user) return `user:${user.id}`;
  const existing = cookies().get(CART_COOKIE)?.value;
  if (existing) return `guest:${existing}`;
  return null;
}

function ensureCartKey() {
  const user = getSessionUser();
  if (user) return { key: `user:${user.id}`, newGuestId: null };
  const existing = cookies().get(CART_COOKIE)?.value;
  if (existing) return { key: `guest:${existing}`, newGuestId: null };
  const newGuestId = crypto.randomUUID();
  return { key: `guest:${newGuestId}`, newGuestId };
}

function computeCartTotals(cart, db) {
  const items = [];
  let subtotal = 0;

  for (const item of cart.items || []) {
    const product = (db.products || []).find((p) => p.id === item.productId && p.published !== false);
    if (!product) continue;
    const unitPrice =
      product.salePrice && product.salePrice < product.regularPrice
        ? Number(product.salePrice)
        : Number(product.regularPrice);
    const availableQty = Math.max(0, (product.stockQty || 0) - (product.reservedQty || 0));
    const quantity = Math.min(Math.max(1, Number(item.quantity || 1)), Math.max(1, availableQty));
    const lineTotal = Number((unitPrice * quantity).toFixed(2));
    subtotal += lineTotal;
    items.push({
      id: item.id,
      productId: product.id,
      name: product.name,
      sku: product.sku,
      slug: product.slug || product.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      image: product.image || (product.images && product.images[0]) || null,
      variant: item.variant || { color: "Obsidian Black", size: "M" },
      unitPrice,
      regularPrice: Number(product.regularPrice),
      quantity,
      minOrderQty: Number(product.minOrderQty || 1),
      availableQty,
      inStock: availableQty > 0,
      lineTotal,
    });
  }

  subtotal = Number(subtotal.toFixed(2));

  // Coupon validation
  let discount = 0;
  let appliedCoupon = null;
  if (cart.couponCode) {
    const code = cart.couponCode.trim().toUpperCase();
    const coupon = (db.coupons || []).find(
      (c) => c.code.toUpperCase() === code && c.status !== "inactive"
    );
    if (coupon) {
      if (coupon.type === "percent") {
        discount = Number(((subtotal * Number(coupon.value || 0)) / 100).toFixed(2));
      } else {
        discount = Math.min(subtotal, Number(coupon.value || 0));
      }
      appliedCoupon = { code: coupon.code, type: coupon.type, value: coupon.value };
    }
  }

  // Gift card validation
  let giftCardApplied = 0;
  let appliedGiftCard = null;
  if (cart.giftCardCode) {
    const gcCode = cart.giftCardCode.trim().toUpperCase();
    const gc = (db.giftCards || []).find(
      (g) => g.code.toUpperCase() === gcCode && g.status === "active" && Number(g.balance) > 0
    );
    if (gc) {
      const afterDiscount = Math.max(0, subtotal - discount);
      giftCardApplied = Number(Math.min(afterDiscount, Number(gc.balance)).toFixed(2));
      appliedGiftCard = { code: gc.code, balance: Number(gc.balance), applied: giftCardApplied };
    }
  }

  const taxableAmount = Math.max(0, subtotal - discount);
  const tax = Number((taxableAmount * 0.085).toFixed(2));
  const shipping =
    items.length === 0
      ? 0
      : cart.deliveryMethod === "express"
      ? 18
      : cart.deliveryMethod === "pickup"
      ? 0
      : subtotal >= 150
      ? 0
      : 10;

  const total = Number(Math.max(0, taxableAmount + tax + shipping - giftCardApplied).toFixed(2));

  return {
    items,
    savedForLater: cart.savedForLater || [],
    appliedCoupon,
    appliedGiftCard,
    deliveryMethod: cart.deliveryMethod || "standard",
    summary: {
      itemCount: items.reduce((s, i) => s + i.quantity, 0),
      subtotal,
      discount,
      tax,
      shipping,
      giftCardApplied,
      total,
    },
  };
}

export const GET = withApiHandler(async () => {
  const db = ensureSeeded();
  if (!db.carts) db.carts = {};
  const key = getCartKey();
  const cart = (key && db.carts[key]) || { items: [], savedForLater: [] };
  return NextResponse.json(computeCartTotals(cart, db));
});

export const POST = withApiHandler(async (request) => {
  const db = ensureSeeded();
  if (!db.carts) db.carts = {};
  const { key, newGuestId } = ensureCartKey();
  if (!db.carts[key]) {
    db.carts[key] = { items: [], savedForLater: [], deliveryMethod: "standard" };
  }
  const cart = db.carts[key];
  const body = await request.json();
  const { action } = body;

  if (action === "add") {
    const product = (db.products || []).find((p) => p.id === body.productId && p.published !== false);
    if (!product) throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
    const availableQty = Math.max(0, (product.stockQty || 0) - (product.reservedQty || 0));
    if (availableQty <= 0) throw new AppError("Product is out of stock", 400, "OUT_OF_STOCK");

    const variant = body.variant || { color: "Obsidian Black", size: "M" };
    const minQty = Number(product.minOrderQty || 1);
    const qty = Math.max(1, Number(body.quantity || 1));
    if (qty < minQty) {
      throw new AppError(`Minimum order quantity for ${product.name} is ${minQty}`, 400, "MOQ_VIOLATION");
    }
    const existing = cart.items.find(
      (i) =>
        i.productId === product.id &&
        (i.variant?.color || "") === (variant.color || "") &&
        (i.variant?.size || "") === (variant.size || "")
    );
    if (existing) {
      existing.quantity = Math.min(availableQty, existing.quantity + qty);
    } else {
      cart.items.push({
        id: `ci-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        productId: product.id,
        variant,
        quantity: Math.min(availableQty, qty),
      });
    }
  } else if (action === "update_qty") {
    const item = cart.items.find((i) => i.id === body.itemId);
    if (!item) throw new AppError("Cart item not found", 404, "ITEM_NOT_FOUND");
    const qty = Number(body.quantity);
    if (qty <= 0) {
      cart.items = cart.items.filter((i) => i.id !== body.itemId);
    } else {
      const product = (db.products || []).find((p) => p.id === item.productId);
      const minQty = Number(product?.minOrderQty || 1);
      if (qty < minQty) {
        throw new AppError(`Minimum order quantity for ${product?.name || "this item"} is ${minQty}`, 400, "MOQ_VIOLATION");
      }
      const availableQty = Math.max(0, (product?.stockQty || 0) - (product?.reservedQty || 0));
      if (availableQty > 0 && qty > availableQty) {
        throw new AppError(`Only ${availableQty} units available for ${product?.name || "this item"}`, 400, "INSUFFICIENT_STOCK");
      }
      item.quantity = qty;
    }
  } else if (action === "remove") {
    cart.items = cart.items.filter((i) => i.id !== body.itemId);
  } else if (action === "save_for_later") {
    const item = cart.items.find((i) => i.id === body.itemId);
    if (item) {
      cart.items = cart.items.filter((i) => i.id !== body.itemId);
      cart.savedForLater = cart.savedForLater || [];
      cart.savedForLater.push(item);
    }
  } else if (action === "move_to_cart") {
    const saved = (cart.savedForLater || []).find((i) => i.id === body.itemId);
    if (saved) {
      cart.savedForLater = cart.savedForLater.filter((i) => i.id !== body.itemId);
      cart.items.push(saved);
    }
  } else if (action === "apply_coupon") {
    const code = (body.code || "").trim().toUpperCase();
    const coupon = (db.coupons || []).find(
      (c) => c.code.toUpperCase() === code && c.status !== "inactive"
    );
    if (!coupon) throw new AppError("Invalid or expired coupon code", 400, "INVALID_COUPON");
    cart.couponCode = coupon.code;
  } else if (action === "remove_coupon") {
    delete cart.couponCode;
  } else if (action === "apply_gift_card") {
    const code = (body.code || "").trim().toUpperCase();
    const gc = (db.giftCards || []).find(
      (g) => g.code.toUpperCase() === code && g.status === "active" && Number(g.balance) > 0
    );
    if (!gc) throw new AppError("Invalid or empty gift card", 400, "INVALID_GIFT_CARD");
    cart.giftCardCode = gc.code;
  } else if (action === "remove_gift_card") {
    delete cart.giftCardCode;
  } else if (action === "set_delivery_method") {
    cart.deliveryMethod = body.deliveryMethod || "standard";
  } else if (action === "clear") {
    cart.items = [];
    delete cart.couponCode;
    delete cart.giftCardCode;
  } else {
    throw new AppError("Unsupported cart action", 400, "INVALID_ACTION");
  }

  writeDb(db);
  const response = NextResponse.json(computeCartTotals(cart, db));
  if (newGuestId) {
    response.cookies.set(CART_COOKIE, newGuestId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    });
  }
  return response;
});
