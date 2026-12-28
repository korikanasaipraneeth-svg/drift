import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";
import {
  ensureCommCollections,
  getAvailableAgents,
} from "@backend/services/communication-analytics.service";

export const GET = withApiHandler(async () => {
  const user = requireAuth();
  const db = ensureCommCollections(ensureSeeded());
  const isStaff = user.role !== "customer";
  const conversations = isStaff
    ? db.chatConversations
    : db.chatConversations.filter((c) => c.customerId === user.id);

  return NextResponse.json({
    conversations,
    agentsOnline: getAvailableAgents(db).length,
  });
});

export const POST = withApiHandler(async (request) => {
  const user = requireAuth();
  const db = ensureCommCollections(ensureSeeded());
  const body = await request.json();
  const { conversationId, message, action } = body;

  if (action === "agent_heartbeat" && user.role !== "customer") {
    const existing = db.agentPresence.find((a) => a.agentId === user.id);
    const now = new Date().toISOString();
    if (existing) {
      existing.status = body.status || "online";
      existing.lastHeartbeat = now;
    } else {
      db.agentPresence.push({
        agentId: user.id,
        name: user.name,
        status: body.status || "online",
        lastHeartbeat: now,
      });
    }
    writeDb(db);
    return NextResponse.json({ agentsOnline: getAvailableAgents(db).length });
  }

  if (!message || String(message).trim().length === 0) {
    throw new AppError("Message is required", 400, "VALIDATION_ERROR");
  }

  const sanitizedMsg = String(message).trim().slice(0, 2000);
  let conv = conversationId
    ? db.chatConversations.find((c) => c.id === conversationId)
    : null;

  if (conv) {
    if (user.role === "customer" && conv.customerId !== user.id) {
      throw new AppError("Unauthorized conversation access", 403, "FORBIDDEN");
    }
    conv.messages.push({
      id: `cmsg-${Date.now()}`,
      senderId: user.id,
      senderName: user.name,
      role: user.role === "customer" ? "customer" : "agent",
      body: sanitizedMsg,
      createdAt: new Date().toISOString(),
    });
    conv.updatedAt = new Date().toISOString();
  } else {
    conv = {
      id: `chat-${Date.now()}`,
      customerId: user.id,
      customerName: user.name,
      status: "open",
      assignedAgentId: null,
      messages: [
        {
          id: `cmsg-${Date.now()}`,
          senderId: user.id,
          senderName: user.name,
          role: "customer",
          body: sanitizedMsg,
          createdAt: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.chatConversations.unshift(conv);
  }

  writeDb(db);
  return NextResponse.json({ conversation: conv }, { status: conversationId ? 200 : 201 });
});
