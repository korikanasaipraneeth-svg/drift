import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requirePermission } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";
import {
  ensurePortalCollections,
  generateSecureToken,
  recordSecurityEvent,
} from "@backend/services/portal.service";

export const GET = withApiHandler(async () => {
  requirePermission("customers:read");
  const db = ensurePortalCollections(ensureSeeded());
  const invitations = (db.invitations || []).map(({ tokenHash, ...rest }) => rest);
  return NextResponse.json({ invitations });
});

export const POST = withApiHandler(async (request) => {
  const actor = requirePermission("customers:write");
  const db = ensurePortalCollections(ensureSeeded());
  const body = await request.json();
  const email = String(body.email || "").trim().toLowerCase();
  const name = String(body.name || "").trim();
  const storeCode = body.storeCode || "default";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError("Valid email address is required", 400, "VALIDATION_ERROR");
  }

  const existingActive = (db.users || []).find(
    (u) => u.email?.toLowerCase() === email && u.isActive !== false
  );
  if (existingActive) {
    throw new AppError("An active account already exists for this email", 409, "DUPLICATE_ACCOUNT");
  }

  // Revoke any prior pending invitations for this email
  (db.invitations || []).forEach((inv) => {
    if (inv.email === email && inv.status === "pending") {
      inv.status = "revoked";
      inv.revokedAt = new Date().toISOString();
    }
  });

  const { raw, hash } = generateSecureToken(32);
  const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
  const invitation = {
    id: `inv-${Date.now()}`,
    email,
    name: name || email.split("@")[0],
    tokenHash: hash,
    status: "pending",
    invitedById: actor.id,
    storeCode,
    expiresAt,
    createdAt: new Date().toISOString(),
  };

  db.invitations.unshift(invitation);
  recordSecurityEvent(db, {
    userId: actor.id,
    email,
    action: "INVITATION_CREATED",
    metadata: { invitationId: invitation.id, storeCode },
  });
  writeDb(db);

  const { tokenHash, ...safeInvitation } = invitation;
  return NextResponse.json(
    {
      invitation: safeInvitation,
      activationUrl: `/activate?token=${encodeURIComponent(raw)}`,
    },
    { status: 201 }
  );
});

export const PATCH = withApiHandler(async (request) => {
  const actor = requirePermission("customers:write");
  const db = ensurePortalCollections(ensureSeeded());
  const { invitationId, action } = await request.json();

  const inv = (db.invitations || []).find((i) => i.id === invitationId);
  if (!inv) {
    throw new AppError("Invitation not found", 404, "INVITATION_NOT_FOUND");
  }

  if (action === "revoke") {
    if (inv.status !== "pending") {
      throw new AppError("Only pending invitations can be revoked", 400, "INVALID_STATE");
    }
    inv.status = "revoked";
    inv.revokedAt = new Date().toISOString();
    recordSecurityEvent(db, {
      userId: actor.id,
      email: inv.email,
      action: "INVITATION_REVOKED",
      metadata: { invitationId: inv.id },
    });
    writeDb(db);
    const { tokenHash, ...safe } = inv;
    return NextResponse.json({ invitation: safe });
  }

  if (action === "resend") {
    if (inv.status === "accepted") {
      throw new AppError("Accepted invitations cannot be resent", 400, "INVALID_STATE");
    }
    const { raw, hash } = generateSecureToken(32);
    inv.tokenHash = hash;
    inv.status = "pending";
    inv.expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
    recordSecurityEvent(db, {
      userId: actor.id,
      email: inv.email,
      action: "INVITATION_RESENT",
      metadata: { invitationId: inv.id },
    });
    writeDb(db);
    const { tokenHash, ...safe } = inv;
    return NextResponse.json({
      invitation: safe,
      activationUrl: `/activate?token=${encodeURIComponent(raw)}`,
    });
  }

  throw new AppError("Unsupported invitation action", 400, "INVALID_ACTION");
});
