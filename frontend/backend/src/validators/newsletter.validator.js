import { AppError } from "@backend/middleware/api-handler";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateNewsletterInput(body) {
  const email = String(body?.email || "").trim().toLowerCase();
  if (!email || !EMAIL_REGEX.test(email)) {
    throw new AppError("Please enter a valid email address.", 400);
  }
  return { email };
}
