import { findSubscriberByEmail, addSubscriber } from "@backend/repositories/newsletter.repository";

export function subscribeToNewsletter({ email }) {
  const existing = findSubscriberByEmail(email);
  if (existing) {
    return { alreadySubscribed: true, message: "You are already subscribed." };
  }
  addSubscriber({ email, subscribedAt: new Date().toISOString() });
  return { alreadySubscribed: false, message: "Subscribed successfully." };
}
