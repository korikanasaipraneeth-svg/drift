import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { getSessionUser } from "@backend/lib/auth";
import { ensureSeeded } from "@backend/lib/seed";
import {
  ensureCheckoutCollections,
  getAvailableDeliveryDates,
  checkInvoiceEligibility,
  calculateShippingCost,
  calculateOrderTax,
} from "@backend/services/checkout.service";

export const GET = withApiHandler(async (request) => {
  const user = getSessionUser();
  const db = ensureCheckoutCollections(ensureSeeded());
  const { searchParams } = new URL(request.url);
  const deliveryMethod = searchParams.get("deliveryMethod") || "standard";
  const subtotal = Number(searchParams.get("subtotal") || 0);
  const country = searchParams.get("country") || "US";
  const state = searchParams.get("state") || "";

  const deliveryDates = getAvailableDeliveryDates(db, { deliveryMethod });
  const pickupLocations = (db.pickupLocations || []).filter((p) => p.isActive !== false);
  const customFields = (db.customCheckoutFields || [])
    .filter((f) => f.enabled !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const savedAddresses = user ? (db.addresses && db.addresses[user.id]) || [] : [];
  const invoiceEligibility = checkInvoiceEligibility(db, user, subtotal);
  const shipping = calculateShippingCost(db, { deliveryMethod, subtotal });
  const tax = calculateOrderTax(db, {
    taxableAmount: subtotal,
    shippingCost: shipping.shippingCost,
    country,
    state,
  });

  return NextResponse.json({
    deliveryDates,
    pickupLocations,
    customFields,
    savedAddresses,
    invoiceEligibility,
    shipping,
    tax,
  });
});
