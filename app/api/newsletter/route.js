import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";

export async function POST(request) {
  try {
    const body = await request.json();
    const email = String(body?.email || "").trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const db = readDb();
    if (db.newsletter.some((entry) => entry.email === email)) {
      return NextResponse.json({ message: "You are already subscribed." }, { status: 200 });
    }

    db.newsletter.push({ email, subscribedAt: new Date().toISOString() });
    writeDb(db);

    return NextResponse.json({ message: "Subscribed successfully." }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
