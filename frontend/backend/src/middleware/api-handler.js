import { NextResponse } from "next/server";

const rateLimitStore = new Map();

export class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function checkRateLimit(key, limit = 20, windowMs = 60_000) {
  const now = Date.now();
  if (rateLimitStore.size > 1000) {
    for (const [k, v] of rateLimitStore.entries()) {
      if (now > v.resetAt) rateLimitStore.delete(k);
    }
  }
  const entry = rateLimitStore.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + windowMs;
  }
  entry.count += 1;
  rateLimitStore.set(key, entry);
  if (entry.count > limit) {
    throw new AppError("Too many requests. Please try again later.", 429);
  }
}

export function withApiHandler(handler) {
  return async (request, context) => {
    const start = Date.now();
    try {
      const response = await handler(request, context);
      const durationMs = Date.now() - start;
      if (response && response.headers) {
        response.headers.set("X-Response-Time", `${durationMs}ms`);
      }
      if (durationMs > 250) {
        console.warn(`[Slow API] ${request?.method || "GET"} ${request?.url || ""} took ${durationMs}ms`);
      }
      return response;
    } catch (err) {
      if (err?.digest === "DYNAMIC_SERVER_USAGE") {
        throw err;
      }
      if (err instanceof AppError) {
        return NextResponse.json({ error: err.message }, { status: err.statusCode });
      }
      if (err instanceof SyntaxError) {
        return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
      }
      console.error("[API Error]", err);
      return NextResponse.json({ error: "Internal server error." }, { status: 500 });
    }
  };
}
