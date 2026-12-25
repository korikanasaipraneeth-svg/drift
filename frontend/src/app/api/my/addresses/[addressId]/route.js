import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";

export const PATCH = withApiHandler(async (request, { params }) => {
  const user = requireAuth();
  const db = ensureSeeded();
  const list = (db.addresses && db.addresses[user.id]) || [];
  const addr = list.find((a) => a.id === params.addressId);
  if (!addr) throw new AppError("Address not found", 404, "ADDRESS_NOT_FOUND");

  const body = await request.json();
  if (body.isDefault) list.forEach((a) => (a.isDefault = false));
  if (body.isBilling) list.forEach((a) => (a.isBilling = false));
  Object.assign(addr, {
    label: body.label ?? addr.label,
    fullName: body.fullName ?? addr.fullName,
    phone: body.phone ?? addr.phone,
    line1: body.line1 ?? addr.line1,
    line2: body.line2 ?? addr.line2,
    city: body.city ?? addr.city,
    state: body.state ?? addr.state,
    postalCode: body.postalCode ?? addr.postalCode,
    country: body.country ?? addr.country,
    isDefault: body.isDefault !== undefined ? Boolean(body.isDefault) : addr.isDefault,
    isBilling: body.isBilling !== undefined ? Boolean(body.isBilling) : addr.isBilling,
  });
  writeDb(db);
  return NextResponse.json({ address: addr });
});

export const DELETE = withApiHandler(async (_request, { params }) => {
  const user = requireAuth();
  const db = ensureSeeded();
  const list = (db.addresses && db.addresses[user.id]) || [];
  const exists = list.some((a) => a.id === params.addressId);
  if (!exists) throw new AppError("Address not found", 404, "ADDRESS_NOT_FOUND");
  db.addresses[user.id] = list.filter((a) => a.id !== params.addressId);
  writeDb(db);
  return NextResponse.json({ deleted: true });
});
