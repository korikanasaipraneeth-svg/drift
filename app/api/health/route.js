import { NextResponse } from "next/server";
import { readDb } from "@/lib/db";

export async function GET() {
  try {
    const db = readDb();
    return NextResponse.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      usersCount: db.users.length,
      ordersCount: db.orders.length,
    });
  } catch (err) {
    return NextResponse.json(
      { status: "error", message: err?.message || "Database unavailable" },
      { status: 500 }
    );
  }
}
