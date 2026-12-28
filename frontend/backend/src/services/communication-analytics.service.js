export function ensureCommCollections(db) {
  if (!Array.isArray(db.chatConversations)) db.chatConversations = [];
  if (!Array.isArray(db.agentPresence)) db.agentPresence = [];
  if (!Array.isArray(db.customerNotifications)) db.customerNotifications = [];
  if (!db.communicationPreferences || typeof db.communicationPreferences !== "object") {
    db.communicationPreferences = {};
  }
  if (!Array.isArray(db.whatsappConsents)) db.whatsappConsents = [];
  if (!Array.isArray(db.whatsappMessages)) db.whatsappMessages = [];
  if (!Array.isArray(db.trackingEvents)) db.trackingEvents = [];
  if (!Array.isArray(db.visitorSessions)) db.visitorSessions = [];
  return db;
}

export function getAvailableAgents(db) {
  ensureCommCollections(db);
  const cutoff = Date.now() - 2 * 60 * 1000; // 2-min heartbeat expiry
  return (db.agentPresence || []).filter(
    (a) => a.status === "online" && new Date(a.lastHeartbeat).getTime() >= cutoff
  );
}

export function createCustomerNotification(db, { userId, category = "orders", title, message, link = null }) {
  ensureCommCollections(db);
  const notif = {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId,
    category,
    title,
    message,
    link,
    read: false,
    createdAt: new Date().toISOString(),
  };
  db.customerNotifications.unshift(notif);
  if (db.customerNotifications.length > 1000) {
    db.customerNotifications.length = 1000;
  }
  return notif;
}

export function getCommunicationPreferences(db, userId) {
  ensureCommCollections(db);
  return (
    db.communicationPreferences[userId] || {
      inApp: true,
      emailTransactional: true,
      emailMarketing: false,
      whatsappTransactional: false,
      whatsappMarketing: false,
    }
  );
}

export function sendWhatsAppTemplateNotification(db, { userId, phone, templateKey, purpose = "transactional" }) {
  ensureCommCollections(db);
  const prefs = getCommunicationPreferences(db, userId);
  const hasConsent = purpose === "marketing" ? prefs.whatsappMarketing : prefs.whatsappTransactional;
  if (!hasConsent) {
    return { status: "skipped", reason: "NO_CUSTOMER_CONSENT" };
  }

  const configured = Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
  const record = {
    id: `wa-${Date.now()}`,
    userId,
    phone: phone ? `****${String(phone).slice(-4)}` : null,
    templateKey,
    purpose,
    status: configured ? "queued" : "blocked",
    reason: configured ? null : "PROVIDER_NOT_CONFIGURED",
    createdAt: new Date().toISOString(),
  };
  db.whatsappMessages.unshift(record);
  return record;
}

export function recordVisitorAndUtmEvent(db, { sessionId, userId = null, route = "/", utm = {}, eventType = "pageview" }) {
  ensureCommCollections(db);
  const now = new Date().toISOString();

  let session = (db.visitorSessions || []).find((s) => s.sessionId === sessionId);
  if (!session) {
    session = {
      sessionId,
      userId,
      landingPage: route,
      currentPage: route,
      utmSource: utm.utm_source || null,
      utmMedium: utm.utm_medium || null,
      utmCampaign: utm.utm_campaign || null,
      startedAt: now,
      lastActivity: now,
    };
    db.visitorSessions.unshift(session);
    if (db.visitorSessions.length > 500) db.visitorSessions.length = 500;
  } else {
    session.currentPage = route;
    session.lastActivity = now;
    if (userId && !session.userId) session.userId = userId;
  }

  const evt = {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sessionId,
    userId,
    eventType,
    route,
    utmSource: utm.utm_source || session.utmSource || null,
    utmMedium: utm.utm_medium || session.utmMedium || null,
    utmCampaign: utm.utm_campaign || session.utmCampaign || null,
    createdAt: now,
  };
  db.trackingEvents.unshift(evt);
  if (db.trackingEvents.length > 1000) db.trackingEvents.length = 1000;
  return { session, event: evt };
}
