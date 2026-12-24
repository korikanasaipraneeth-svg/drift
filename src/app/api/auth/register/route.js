import { NextResponse } from "next/server";
import { withApiHandler, checkRateLimit } from "@/middleware/api-handler";
import { validateRegisterInput } from "@/validators/auth.validator";
import { registerUser } from "@/services/auth.service";

export const POST = withApiHandler(async (request) => {
  const ip = request.headers.get("x-forwarded-for") || "local";
  checkRateLimit(`register:${ip}`, 10, 60_000);

  const body = await request.json();
  const input = validateRegisterInput(body);
  const user = registerUser(input);

  return NextResponse.json({ user }, { status: 201 });
});
