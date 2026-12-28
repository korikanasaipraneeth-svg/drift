import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { withApiHandler, checkRateLimit } from "@backend/middleware/api-handler";
import { validateLoginInput } from "@backend/validators/auth.validator";
import { loginUser } from "@backend/services/auth.service";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";

const CART_COOKIE = "cw_cart_id";

export const POST = withApiHandler(async (request) => {
  const ip = request.headers.get("x-forwarded-for") || "local";
  checkRateLimit(`login:${ip}`, 20, 60_000);

  const body = await request.json();
  const input = validateLoginInput(body);
  const user = await loginUser(input);

  // Merge guest cart into authenticated user's cart if present
  const guestId = cookies().get(CART_COOKIE)?.value;
  if (guestId && user?.id) {
    const db = ensureSeeded();
    const guestKey = `guest:${guestId}`;
    const userKey = `user:${user.id}`;
    const guestCart = db.carts?.[guestKey];
    if (guestCart && Array.isArray(guestCart.items) && guestCart.items.length > 0) {
      if (!db.carts[userKey]) {
        db.carts[userKey] = { items: [], savedForLater: [], deliveryMethod: "standard" };
      }
      const userCart = db.carts[userKey];
      for (const gItem of guestCart.items) {
        const existing = userCart.items.find(
          (uItem) =>
            uItem.productId === gItem.productId &&
            JSON.stringify(uItem.variant || {}) === JSON.stringify(gItem.variant || {})
        );
        if (existing) {
          existing.quantity = Number(existing.quantity || 1) + Number(gItem.quantity || 1);
        } else {
          userCart.items.push(gItem);
        }
      }
      if (!userCart.couponCode && guestCart.couponCode) {
        userCart.couponCode = guestCart.couponCode;
      }
      userCart.updatedAt = new Date().toISOString();
      delete db.carts[guestKey];
      writeDb(db);
    }
  }

  const response = NextResponse.json({ user });
  if (guestId) {
    response.cookies.set(CART_COOKIE, "", { path: "/", maxAge: 0 });
  }
  return response;
});
