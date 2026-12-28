import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requireAuth } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";

function escapePdfText(str) {
  return String(str || "")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E]/g, " ");
}

function buildInvoicePdf(invoice, order) {
  const lines = [
    `DRIFT ATELIER - CUSTOMER INVOICE`,
    `Invoice Number: ${invoice.number || invoice.id}`,
    `Order Reference: ${order?.reference || invoice.orderId || "-"}`,
    `Issued Date: ${invoice.issuedAt ? new Date(invoice.issuedAt).toLocaleDateString() : "-"}`,
    `Due Date: ${invoice.dueAt ? new Date(invoice.dueAt).toLocaleDateString() : "-"}`,
    `Status: ${String(invoice.status || "open").toUpperCase()}`,
    `--------------------------------------------------`,
    `Subtotal: ${invoice.currency || "USD"} ${Number(invoice.subtotal ?? invoice.total ?? 0).toFixed(2)}`,
    `Tax: ${invoice.currency || "USD"} ${Number(invoice.tax ?? 0).toFixed(2)}`,
    `Total: ${invoice.currency || "USD"} ${Number(invoice.total ?? 0).toFixed(2)}`,
    `Amount Paid: ${invoice.currency || "USD"} ${Number(invoice.amountPaid ?? 0).toFixed(2)}`,
    `Outstanding: ${invoice.currency || "USD"} ${Number(invoice.outstanding ?? 0).toFixed(2)}`,
  ];

  const textOps = lines
    .map((line, i) => `1 0 0 1 50 ${750 - i * 20} Tm (${escapePdfText(line)}) Tj`)
    .join("\n");

  const stream = `BT\n/F1 11 Tf\n${textOps}\nET`;
  const objects = [
    `1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj`,
    `2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj`,
    `3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj`,
    `4 0 obj << /Length ${Buffer.byteLength(stream, "utf8")} >> stream\n${stream}\nendstream endobj`,
    `5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj + "\n";
  }
  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf, "utf8");
}

export const GET = withApiHandler(async (_request, { params }) => {
  const user = requireAuth();
  const db = ensureSeeded();

  const invoice = (db.invoices || []).find(
    (inv) => (inv.id === params.invoiceId || inv.number === params.invoiceId) && inv.customerId === user.id
  );
  if (!invoice) {
    throw new AppError("Invoice not found", 404, "INVOICE_NOT_FOUND");
  }

  const order = (db.orders || []).find((o) => o.id === invoice.orderId && o.customerId === user.id) || null;
  const pdfBuffer = buildInvoicePdf(invoice, order);
  const safeFilename = String(invoice.number || invoice.id).replace(/[^a-zA-Z0-9_-]/g, "_");

  return new NextResponse(pdfBuffer, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="invoice-${safeFilename}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
});
