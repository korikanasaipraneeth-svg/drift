import { NextResponse } from "next/server";
import { withApiHandler, checkRateLimit } from "@backend/middleware/api-handler";
import { validateNewsletterInput } from "@backend/validators/newsletter.validator";
import { subscribeToNewsletter } from "@backend/services/newsletter.service";

export const POST = withApiHandler(async (request) => {
  const ip = request.headers.get("x-forwarded-for") || "local";
  checkRateLimit(`newsletter:${ip}`, 15, 60_000);

  const body = await request.json();
  const input = validateNewsletterInput(body);
  const result = subscribeToNewsletter(input);

  return NextResponse.json(
    { message: result.message },
    { status: result.alreadySubscribed ? 200 : 201 }
  );
});
