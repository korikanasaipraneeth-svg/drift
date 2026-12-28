import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";
import { verifyPassword, hashPassword, setSessionCookie } from "@backend/lib/auth";
import { ensurePortalCollections, recordSecurityEvent } from "@backend/services/portal.service";

export const GET = withApiHandler(async () => {
  const user = requireAuth();
  const db = ensurePortalCollections(ensureSeeded());
  const sessions = (db.sessions || []).filter((s) => s.userId === user.id && !s.revokedAt);
  const activity = (db.securityAuditLogs || []).filter((l) => l.userId === user.id).slice(0, 15);
  return NextResponse.json({ sessions, activity });
});

export const POST = withApiHandler(async (request) => {
  const user = requireAuth();
  const db = ensurePortalCollections(ensureSeeded());
  const record = (db.users || []).find((u) => u.id === user.id);
  if (!record) throw new AppError("User not found", 404, "USER_NOT_FOUND");

  const { currentPassword, newPassword } = await request.json();
  if (!currentPassword || !newPassword || String(newPassword).length < 8) {
    throw new AppError("Current password and new password (min 8 chars) are required", 400, "VALIDATION_ERROR");
  }
  if (!/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
    throw new AppError("New password must include at least one letter and one number", 400, "WEAK_PASSWORD");
  }
  if (!verifyPassword(currentPassword, record.passwordHash)) {
    recordSecurityEvent(db, {
      userId: user.id,
      email: user.email,
      action: "PASSWORD_CHANGE_FAILED",
    });
    writeDb(db);
    throw new AppError("Current password is incorrect", 401, "INVALID_PASSWORD");
  }

  record.passwordHash = hashPassword(newPassword);
  // Revoke prior sessions on password change
  (db.sessions || []).forEach((s) => {
    if (s.userId === user.id && !s.revokedAt) {
      s.revokedAt = new Date().toISOString();
    }
  });

  recordSecurityEvent(db, {
    userId: user.id,
    email: user.email,
    action: "PASSWORD_CHANGED",
  });
  writeDb(db);

  // Rotate session cookie
  setSessionCookie(record);

  return NextResponse.json({ message: "Password updated successfully" });
});

export const DELETE = withApiHandler(async (request) => {
  const user = requireAuth();
  const db = ensurePortalCollections(ensureSeeded());
  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get("sessionId");
  const allOther = searchParams.get("allOther") === "true";

  let revokedCount = 0;
  (db.sessions || []).forEach((s) => {
    if (s.userId === user.id && !s.revokedAt && (allOther || s.id === sessionId)) {
      s.revokedAt = new Date().toISOString();
      revokedCount += 1;
    }
  });

  recordSecurityEvent(db, {
    userId: user.id,
    email: user.email,
    action: "SESSION_REVOKED",
    metadata: { sessionId, allOther, revokedCount },
  });
  writeDb(db);

  return NextResponse.json({ message: `Revoked ${revokedCount} session(s)`, revokedCount });
});
