import { readDb, writeDb } from "@/lib/db";

export function findSubscriberByEmail(email) {
  const db = readDb();
  return db.newsletter.find((entry) => entry.email === email) || null;
}

export function addSubscriber(entry) {
  const db = readDb();
  db.newsletter.push(entry);
  writeDb(db);
  return entry;
}
