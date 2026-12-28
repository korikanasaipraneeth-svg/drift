import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";
import {
  ensureCommCollections,
  getCommunicationPreferences,
} from "@backend/services/communication-analytics.service";

export const GET = withApiHandler(async (request) => {
  const user = requireAuth();
  const db = ensureCommCollections(ensureSeeded());
  const { searchParams } = new URL(request.url);
  const category = (searchParams.get("category") || "").trim().toLowerCase();

  let notifications = (db.customerNotifications || []).filter((n) => n.userId === user.id);
  const unreadCount = notifications.filter((n) => !n.read).length;
  if (category && category !== "all") {
    notifications = notifications.filter((n) => (n.category || "").toLowerCase() === category);
  }

  return NextResponse.json({
    notifications: notifications.slice(0, 50),
    unreadCount,
    preferences: getCommunicationPreferences(db, user.id),
  });
});

export const PATCH = withApiHandler(async (request) => {
  const user = requireAuth();
  const db = ensureCommCollections(ensureSeeded());
  const body = await request.json();

  if (body.markAllRead) {
    db.customerNotifications.forEach((n) => {
      if (n.userId === user.id) n.read = true;
    });
  } else if (body.notificationId) {
    const notif = db.customerNotifications.find(
      (n) => n.id === body.notificationId && n.userId === user.id
    );
    if (notif) notif.read = true;
  }

  if (body.preferences && typeof body.preferences === "object") {
    const current = getCommunicationPreferences(db, user.id);
    db.communicationPreferences[user.id] = {
      ...current,
      inApp: body.preferences.inApp !== undefined ? Boolean(body.preferences.inApp) : current.inApp,
      emailMarketing:
        body.preferences.emailMarketing !== undefined
          ? Boolean(body.preferences.emailMarketing)
          : current.emailMarketing,
      whatsappTransactional:
        body.preferences.whatsappTransactional !== undefined
          ? Boolean(body.preferences.whatsappTransactional)
          : current.whatsappTransactional,
      whatsappMarketing:
        body.preferences.whatsappMarketing !== undefined
          ? Boolean(body.preferences.whatsappMarketing)
          : current.whatsappMarketing,
    };
  }

  writeDb(db);
  return NextResponse.json({
    unreadCount: db.customerNotifications.filter((n) => n.userId === user.id && !n.read).length,
    preferences: getCommunicationPreferences(db, user.id),
  });
});
