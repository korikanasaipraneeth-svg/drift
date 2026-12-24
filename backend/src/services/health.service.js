import { readDb } from "@backend/lib/db";

export function getHealthStatus() {
  const db = readDb();
  return {
    status: "ok",
    timestamp: new Date().toISOString(),
    usersCount: db.users.length,
    ordersCount: db.orders.length,
  };
}
