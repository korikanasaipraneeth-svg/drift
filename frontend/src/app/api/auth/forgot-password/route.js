import crypto from "crypto";
import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";

export const POST = withApiHandler(async (request) => {
  const { email } = await request.json();
  if (!email) throw new AppError("Email is required", 400, "VALIDATION_ERROR");

  const db = ensureSeeded();
  const user = (db.users || []).find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!db.passwordResets) db.passwordResets = {};

  let token = null;
  if (user) {
    token = crypto.randomBytes(24).toString("hex");
    db.passwordResets[token] = {
      userId: user.id,
      email: user.email,
      expiresAt: Date.now() + 30 * 60 * 1000,
    };
    writeDb(db);
  }

  return NextResponse.json({
    message: "If an account exists for that email, a password reset link has been generated.",
    resetToken: process.env.NODE_ENV !== "production" ? token : undefined,
  });
});
