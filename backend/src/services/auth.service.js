import crypto from "crypto";
import { findUserByEmail, createUser } from "@backend/repositories/user.repository";
import { hashPassword, verifyPassword, setSessionCookie, clearSessionCookie, getSessionUser } from "@backend/lib/auth";
import { ensureSeeded } from "@backend/lib/seed";
import { AppError } from "@backend/middleware/api-handler";

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role || "customer",
  };
}

export async function loginUser({ email, password }) {
  ensureSeeded();
  const user = await findUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new AppError("Invalid email or password.", 401);
  }
  setSessionCookie(user);
  return sanitizeUser(user);
}

export async function registerUser({ name, email, password }) {
  ensureSeeded();
  if (await findUserByEmail(email)) {
    throw new AppError("An account with this email already exists.", 409);
  }
  const newUser = {
    id: crypto.randomUUID(),
    name,
    email,
    passwordHash: hashPassword(password),
    role: "customer",
    createdAt: new Date().toISOString(),
  };
  await createUser(newUser);
  setSessionCookie(newUser);
  return sanitizeUser(newUser);
}

export function logoutUser() {
  clearSessionCookie();
}

export function getCurrentUser() {
  const user = getSessionUser();
  return user ? sanitizeUser(user) : null;
}
