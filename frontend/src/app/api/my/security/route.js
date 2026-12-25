import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";
import { verifyPassword, hashPassword } from "@backend/lib/auth";

export const POST = withApiHandler(async (request) => {
  const user = requireAuth();
  const db = ensureSeeded();
  const record = (db.users || []).find((u) => u.id === user.id);
  if (!record) throw new AppError("User not found", 404, "USER_NOT_FOUND");

  const { currentPassword, newPassword } = await request.json();
  if (!currentPassword || !newPassword || newPassword.length < 8) {
    throw new AppError("Current password and new password (min 8 chars) are required", 400, "VALIDATION_ERROR");
  }
  if (!verifyPassword(currentPassword, record.passwordHash)) {
    throw new AppError("Current password is incorrect", 401, "INVALID_PASSWORD");
  }

  record.passwordHash = hashPassword(newPassword);
  writeDb(db);
  return NextResponse.json({ message: "Password updated successfully" });
});
