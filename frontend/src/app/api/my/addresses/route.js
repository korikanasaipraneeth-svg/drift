import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";

export const GET = withApiHandler(async () => {
  const user = requireAuth();
  const db = ensureSeeded();
  const addresses = (db.addresses && db.addresses[user.id]) || [];
  return NextResponse.json({ addresses });
});

export const POST = withApiHandler(async (request) => {
  const user = requireAuth();
  const db = ensureSeeded();
  const body = await request.json();
  if (!body.line1 || !body.city || !body.postalCode) {
    throw new AppError("Address line 1, city, and postal code are required", 400, "VALIDATION_ERROR");
  }
  if (!db.addresses) db.addresses = {};
  const list = db.addresses[user.id] || [];
  const addr = {
    id: `addr-${Date.now()}`,
    label: body.label || "Home",
    fullName: body.fullName || user.name,
    phone: body.phone || "",
    line1: body.line1,
    line2: body.line2 || "",
    city: body.city,
    state: body.state || "",
    postalCode: body.postalCode,
    country: body.country || "US",
    isDefault: Boolean(body.isDefault),
    isBilling: Boolean(body.isBilling),
  };
  if (addr.isDefault) list.forEach((a) => (a.isDefault = false));
  if (addr.isBilling) list.forEach((a) => (a.isBilling = false));
  list.push(addr);
  db.addresses[user.id] = list;
  writeDb(db);
  return NextResponse.json({ address: addr }, { status: 201 });
});
