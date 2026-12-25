import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";

export const GET = withApiHandler(async () => {
  const user = requireAuth();
  const db = ensureSeeded();
  const tickets = (db.supportTickets || []).filter((t) => t.customerId === user.id);
  return NextResponse.json({ tickets });
});

export const POST = withApiHandler(async (request) => {
  const user = requireAuth();
  const db = ensureSeeded();
  const body = await request.json();
  if (!body.subject || !body.description) {
    throw new AppError("Subject and description are required", 400, "VALIDATION_ERROR");
  }
  const ticket = {
    id: `tkt-${Date.now()}`,
    reference: `TKT-${Date.now().toString().slice(-5)}`,
    customerId: user.id,
    subject: body.subject.trim(),
    category: body.category || "Order Inquiry",
    priority: body.priority || "normal",
    status: "open",
    messages: [
      {
        id: `msg-${Date.now()}`,
        sender: user.name,
        role: "customer",
        body: body.description.trim(),
        createdAt: new Date().toISOString(),
      },
    ],
    createdAt: new Date().toISOString(),
  };
  if (!db.supportTickets) db.supportTickets = [];
  db.supportTickets.unshift(ticket);
  writeDb(db);
  return NextResponse.json({ ticket }, { status: 201 });
});
