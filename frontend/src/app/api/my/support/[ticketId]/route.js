import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";

export const GET = withApiHandler(async (_request, { params }) => {
  const user = requireAuth();
  const db = ensureSeeded();
  const ticket = (db.supportTickets || []).find(
    (t) => (t.id === params.ticketId || t.reference === params.ticketId) && t.customerId === user.id
  );
  if (!ticket) throw new AppError("Ticket not found", 404, "TICKET_NOT_FOUND");
  return NextResponse.json({ ticket });
});

export const POST = withApiHandler(async (request, { params }) => {
  const user = requireAuth();
  const db = ensureSeeded();
  const ticket = (db.supportTickets || []).find(
    (t) => (t.id === params.ticketId || t.reference === params.ticketId) && t.customerId === user.id
  );
  if (!ticket) throw new AppError("Ticket not found", 404, "TICKET_NOT_FOUND");

  const body = await request.json();
  if (body.action === "close") {
    ticket.status = "closed";
  } else if (body.message) {
    ticket.messages.push({
      id: `msg-${Date.now()}`,
      sender: user.name,
      role: "customer",
      body: body.message.trim(),
      createdAt: new Date().toISOString(),
    });
  } else {
    throw new AppError("Message or action is required", 400, "VALIDATION_ERROR");
  }
  writeDb(db);
  return NextResponse.json({ ticket });
});
