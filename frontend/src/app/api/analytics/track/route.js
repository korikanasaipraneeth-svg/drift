import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { getSessionUser } from "@backend/lib/auth";
import { requirePermission } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";
import {
  ensureCommCollections,
  recordVisitorAndUtmEvent,
} from "@backend/services/communication-analytics.service";

export const GET = withApiHandler(async () => {
  requirePermission("reports:read");
  const db = ensureCommCollections(ensureSeeded());
  const cutoff = Date.now() - 5 * 60 * 1000;
  const activeSessions = (db.visitorSessions || []).filter(
    (s) => new Date(s.lastActivity).getTime() >= cutoff
  );

  const campaigns = {};
  for (const evt of db.trackingEvents || []) {
    if (!evt.utmCampaign) continue;
    if (!campaigns[evt.utmCampaign]) {
      campaigns[evt.utmCampaign] = { campaign: evt.utmCampaign, visits: 0, source: evt.utmSource };
    }
    campaigns[evt.utmCampaign].visits += 1;
  }

  return NextResponse.json({
    activeVisitors: activeSessions.length,
    authenticatedVisitors: activeSessions.filter((s) => Boolean(s.userId)).length,
    anonymousVisitors: activeSessions.filter((s) => !s.userId).length,
    activeSessions: activeSessions.slice(0, 50),
    campaigns: Object.values(campaigns),
  });
});

export const POST = withApiHandler(async (request) => {
  const user = getSessionUser();
  const db = ensureCommCollections(ensureSeeded());
  const body = await request.json();

  if (body.consent === false) {
    return NextResponse.json({ tracked: false, reason: "CONSENT_DECLINED" });
  }

  const sessionId =
    cookies().get("cw_cart_id")?.value ||
    body.sessionId ||
    `vis-${Date.now()}`;

  const result = recordVisitorAndUtmEvent(db, {
    sessionId,
    userId: user?.id || null,
    route: String(body.route || "/").slice(0, 200),
    utm: body.utm || {},
    eventType: String(body.eventType || "pageview").slice(0, 40),
  });

  writeDb(db);
  return NextResponse.json({ tracked: true, eventId: result.event.id });
});
