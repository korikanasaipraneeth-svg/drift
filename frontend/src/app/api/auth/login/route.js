import { NextResponse } from "next/server";
import { withApiHandler, checkRateLimit } from "@backend/middleware/api-handler";
import { validateLoginInput } from "@backend/validators/auth.validator";
import { loginUser } from "@backend/services/auth.service";

export const POST = withApiHandler(async (request) => {
  const ip = request.headers.get("x-forwarded-for") || "local";
  checkRateLimit(`login:${ip}`, 20, 60_000);

  const body = await request.json();
  const input = validateLoginInput(body);
  const user = await loginUser(input);

  return NextResponse.json({ user });
});
