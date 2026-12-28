import { NextResponse } from "next/server";
import { verifyRazorpayWebhookSignature, verifyStripeWebhookSignature } from "@backend/lib/payments";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";
import { reconcileWebhookEvent } from "@backend/services/returns-reconciliation.service";

export async function POST(request) {
  const rawBody = await request.text();
  const razorpaySig = request.headers.get("x-razorpay-signature");
  const stripeSig = request.headers.get("stripe-signature");

  let provider = null;
  if (razorpaySig) {
    if (!verifyRazorpayWebhookSignature(rawBody, razorpaySig)) {
      return NextResponse.json({ error: "Invalid Razorpay webhook signature" }, { status: 400 });
    }
    provider = "razorpay";
  } else if (stripeSig) {
    if (!verifyStripeWebhookSignature(rawBody, stripeSig)) {
      return NextResponse.json({ error: "Invalid Stripe webhook signature" }, { status: 400 });
    }
    provider = "stripe";
  } else {
    return NextResponse.json({ error: "Missing webhook signature" }, { status: 400 });
  }

  const payload = JSON.parse(rawBody);
  const eventId = payload.id || payload.event_id || `${provider}:${Date.now()}`;

  const db = ensureSeeded();
  if (!Array.isArray(db.processedWebhookEvents)) {
    db.processedWebhookEvents = [];
  }

  // Duplicate webhook protection
  if (db.processedWebhookEvents.includes(eventId)) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  db.processedWebhookEvents.push(eventId);
  if (db.processedWebhookEvents.length > 500) {
    db.processedWebhookEvents = db.processedWebhookEvents.slice(-500);
  }

  const reconciliation = reconcileWebhookEvent(db, { provider, eventId, payload });
  writeDb(db);
  return NextResponse.json({ received: true, provider, eventId, reconciliation });
}
