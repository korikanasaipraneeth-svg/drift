import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";

export const PATCH = withApiHandler(async (request) => {
  const user = requireAuth();
  const db = ensureSeeded();
  const record = (db.users || []).find((u) => u.id === user.id);
  if (!record) throw new AppError("User not found", 404, "USER_NOT_FOUND");

  const body = await request.json();
  if (body.name) record.name = body.name.trim();
  if (body.phone !== undefined) record.phone = body.phone.trim();
  writeDb(db);

  return NextResponse.json({
    profile: { id: record.id, name: record.name, email: record.email, phone: record.phone || "" },
  });
});
