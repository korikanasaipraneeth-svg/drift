import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requirePermission } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";
import { ensurePortalCollections } from "@backend/services/portal.service";

export const GET = withApiHandler(async () => {
  requirePermission("settings:read");
  const db = ensurePortalCollections(ensureSeeded());
  return NextResponse.json({ websites: db.stores || [] });
});

export const POST = withApiHandler(async (request) => {
  requirePermission("settings:write");
  const db = ensurePortalCollections(ensureSeeded());
  const body = await request.json();

  if (!body.code || !body.name) {
    throw new AppError("Website code and name are required", 400, "VALIDATION_ERROR");
  }

  const code = String(body.code).trim().toLowerCase().replace(/[^a-z0-9-_]/g, "");
  let site = (db.stores || []).find((s) => s.code === code);
  if (site) {
    site.name = String(body.name).trim();
    if (body.currency) site.currency = String(body.currency).toUpperCase();
    if (body.guestCheckoutPolicy) site.guestCheckoutPolicy = body.guestCheckoutPolicy;
    if (body.isActive !== undefined) site.isActive = Boolean(body.isActive);
  } else {
    site = {
      id: `store-${Date.now()}`,
      code,
      name: String(body.name).trim(),
      currency: String(body.currency || "USD").toUpperCase(),
      taxRate: Number(body.taxRate ?? 8.5),
      guestCheckoutPolicy: body.guestCheckoutPolicy || "optional",
      registrationPolicy: body.registrationPolicy || "open",
      sharedCustomerAuth: true,
      isActive: true,
    };
    db.stores.push(site);
  }

  writeDb(db);
  return NextResponse.json({ website: site }, { status: 201 });
});
