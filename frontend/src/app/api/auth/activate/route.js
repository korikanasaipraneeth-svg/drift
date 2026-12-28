import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";
import { hashPassword, setSessionCookie } from "@backend/lib/auth";
import {
  ensurePortalCollections,
  hashToken,
  recordSecurityEvent,
} from "@backend/services/portal.service";

export const POST = withApiHandler(async (request) => {
  const db = ensurePortalCollections(ensureSeeded());
  const { token, password, name } = await request.json();

  if (!token || !password || String(password).length < 8) {
    throw new AppError("Valid activation token and password (min 8 chars) are required", 400, "VALIDATION_ERROR");
  }

  const tokenHash = hashToken(token);
  const inv = (db.invitations || []).find((i) => i.tokenHash === tokenHash);

  if (!inv) {
    throw new AppError("Invalid or expired activation token", 400, "INVALID_TOKEN");
  }
  if (inv.status !== "pending") {
    throw new AppError("This invitation has already been used or revoked", 400, "TOKEN_CONSUMED");
  }
  if (new Date(inv.expiresAt).getTime() < Date.now()) {
    inv.status = "expired";
    writeDb(db);
    throw new AppError("This invitation has expired", 400, "TOKEN_EXPIRED");
  }

  let user = (db.users || []).find((u) => u.email?.toLowerCase() === inv.email.toLowerCase());
  if (user && user.isActive !== false) {
    throw new AppError("An active account already exists for this email", 409, "DUPLICATE_ACCOUNT");
  }

  if (!user) {
    user = {
      id: `cust-${Date.now()}`,
      email: inv.email,
      name: String(name || inv.name || inv.email.split("@")[0]).trim(),
      role: "customer",
      isActive: true,
      passwordHash: hashPassword(password),
      storeCode: inv.storeCode || "default",
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
  } else {
    user.isActive = true;
    user.passwordHash = hashPassword(password);
    if (name) user.name = String(name).trim();
  }

  inv.status = "accepted";
  inv.acceptedAt = new Date().toISOString();

  recordSecurityEvent(db, {
    userId: user.id,
    email: user.email,
    action: "INVITATION_ACCEPTED",
    metadata: { invitationId: inv.id },
  });
  writeDb(db);

  setSessionCookie(user);
  return NextResponse.json({
    message: "Account activated successfully",
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  });
});
