import { NextResponse } from "next/server";
import { withApiHandler, checkRateLimit } from "@/middleware/api-handler";
import { validateLoginInput } from "@/validators/auth.validator";
import { loginUser } from "@/services/auth.service";

export const POST = withApiHandler(async (request) => {
  const ip = request.headers.get("x-forwarded-for") || "local";
  checkRateLimit(`login:${ip}`, 20, 60_000);

  const body = await request.json();
  const input = validateLoginInput(body);
  const user = loginUser(input);

  return NextResponse.json({ user });
});
