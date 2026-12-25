import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";
import { hashPassword } from "@backend/lib/auth";

export const POST = withApiHandler(async (request) => {
  const { token, password } = await request.json();
  if (!token || !password || password.length < 8) {
    throw new AppError("Valid token and password (min 8 chars) are required", 400, "VALIDATION_ERROR");
  }

  const db = ensureSeeded();
  const reset = db.passwordResets?.[token];
  if (!reset || Date.now() > reset.expiresAt) {
    throw new AppError("Reset token is invalid or expired", 400, "INVALID_TOKEN");
  }

  const user = (db.users || []).find((u) => u.id === reset.userId);
  if (!user) throw new AppError("User not found", 404, "USER_NOT_FOUND");

  user.passwordHash = hashPassword(password);
  delete db.passwordResets[token];
  writeDb(db);

  return NextResponse.json({ message: "Password has been reset successfully." });
});
