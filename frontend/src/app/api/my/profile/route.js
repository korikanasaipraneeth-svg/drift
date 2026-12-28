import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";
import { ensurePortalCollections } from "@backend/services/portal.service";

function formatProfile(record, db) {
  const orders = (db.orders || []).filter((o) => o.customerId === record.id);
  const addresses = (db.addresses && db.addresses[record.id]) || [];
  const wishlistIds = (db.wishlists && db.wishlists[record.id]) || [];
  return {
    id: record.id,
    name: record.name || "",
    email: record.email || "",
    phone: record.phone || "",
    tier: record.tier || "standard",
    loyaltyPoints: Number(record.loyaltyPoints ?? 0),
    preferredLanguage: record.preferredLanguage || "en",
    preferredCurrency: record.preferredCurrency || "USD",
    dateOfBirth: record.dateOfBirth || "",
    gender: record.gender || "",
    companyName: record.companyName || "",
    taxId: record.taxId || "",
    marketingOptIn: Boolean(record.marketingOptIn),
    createdAt: record.createdAt || new Date().toISOString(),
    updatedAt: record.updatedAt || null,
    stats: {
      totalOrders: orders.length,
      savedAddresses: addresses.length,
      wishlistCount: wishlistIds.length,
    },
  };
}

export const GET = withApiHandler(async () => {
  const user = requireAuth();
  const db = ensurePortalCollections(ensureSeeded());
  const record = (db.users || []).find((u) => u.id === user.id);
  if (!record) throw new AppError("User not found", 404, "USER_NOT_FOUND");

  return NextResponse.json({
    profile: formatProfile(record, db),
    stores: (db.stores || []).filter((s) => s.isActive !== false).map((s) => ({
      code: s.code,
      name: s.name,
      currency: s.currency,
    })),
  });
});

export const PATCH = withApiHandler(async (request) => {
  const user = requireAuth();
  const db = ensurePortalCollections(ensureSeeded());
  const record = (db.users || []).find((u) => u.id === user.id);
  if (!record) throw new AppError("User not found", 404, "USER_NOT_FOUND");

  const body = await request.json();
  if (body.name !== undefined) {
    const trimmed = String(body.name).trim();
    if (trimmed.length < 2) {
      throw new AppError("Full name must be at least 2 characters", 400, "VALIDATION_ERROR");
    }
    record.name = trimmed;
  }
  if (body.phone !== undefined) record.phone = String(body.phone).trim().slice(0, 30);
  if (body.preferredLanguage !== undefined) record.preferredLanguage = String(body.preferredLanguage).slice(0, 10);
  if (body.preferredCurrency !== undefined) record.preferredCurrency = String(body.preferredCurrency).toUpperCase().slice(0, 5);
  if (body.dateOfBirth !== undefined) record.dateOfBirth = String(body.dateOfBirth).slice(0, 20);
  if (body.gender !== undefined) record.gender = String(body.gender).slice(0, 30);
  if (body.companyName !== undefined) record.companyName = String(body.companyName).trim().slice(0, 100);
  if (body.taxId !== undefined) record.taxId = String(body.taxId).trim().slice(0, 40);
  if (body.marketingOptIn !== undefined) record.marketingOptIn = Boolean(body.marketingOptIn);
  record.updatedAt = new Date().toISOString();

  writeDb(db);

  return NextResponse.json({
    profile: formatProfile(record, db),
  });
});
