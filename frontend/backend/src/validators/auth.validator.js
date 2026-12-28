import { AppError } from "@backend/middleware/api-handler";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLoginInput(body) {
  const email = String(body?.email || "").trim().toLowerCase();
  const password = String(body?.password || "");
  if (!email || !password) {
    throw new AppError("Email and password are required.", 400);
  }
  return { email, password };
}

export function validateRegisterInput(body) {
  const name = String(body?.name || "").trim();
  const email = String(body?.email || "").trim().toLowerCase();
  const password = String(body?.password || "");

  if (!name || name.length < 2) {
    throw new AppError("Name must be at least 2 characters.", 400);
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    throw new AppError("Please enter a valid email address.", 400);
  }
  if (!password || password.length < 6) {
    throw new AppError("Password must be at least 6 characters.", 400);
  }
  return { name, email, password };
}
