import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";

export const GET = withApiHandler(async (_request, { params }) => {
  const user = requireAuth();
  const db = ensureSeeded();
  const invoice = (db.invoices || []).find(
    (inv) => (inv.id === params.invoiceId || inv.number === params.invoiceId) && inv.customerId === user.id
  );
  if (!invoice) throw new AppError("Invoice not found", 404, "INVOICE_NOT_FOUND");
  const order = (db.orders || []).find((o) => o.id === invoice.orderId && o.customerId === user.id) || null;
  return NextResponse.json({ invoice, order });
});

export const POST = withApiHandler(async (_request, { params }) => {
  const user = requireAuth();
  const db = ensureSeeded();
  const invoice = (db.invoices || []).find(
    (inv) => (inv.id === params.invoiceId || inv.number === params.invoiceId) && inv.customerId === user.id
  );
  if (!invoice) throw new AppError("Invoice not found", 404, "INVOICE_NOT_FOUND");
  if (invoice.status === "paid") throw new AppError("Invoice is already paid", 400, "ALREADY_PAID");

  invoice.status = "paid";
  invoice.amountPaid = invoice.total;
  invoice.outstanding = 0;
  db.payments.unshift({
    id: `pay-${Date.now()}`,
    reference: `TXN-${Date.now().toString().slice(-6)}`,
    orderId: invoice.orderId,
    invoiceId: invoice.id,
    customerId: user.id,
    amount: invoice.total,
    currency: "USD",
    method: "card",
    status: "paid",
    createdAt: new Date().toISOString(),
  });
  writeDb(db);
  return NextResponse.json({ invoice });
});
