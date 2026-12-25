import { NextResponse } from "next/server";
import { withApiHandler, checkRateLimit } from "@backend/middleware/api-handler";
import { validateRegisterInput } from "@backend/validators/auth.validator";
import { registerUser } from "@backend/services/auth.service";

export const POST = withApiHandler(async (request) => {
  const ip = request.headers.get("x-forwarded-for") || "local";
  checkRateLimit(`register:${ip}`, 10, 60_000);

  const body = await request.json();
  const input = validateRegisterInput(body);
  const user = await registerUser(input);

  return NextResponse.json({ user }, { status: 201 });
});
