import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { logoutUser } from "@backend/services/auth.service";

export const POST = withApiHandler(async () => {
  logoutUser();
  return NextResponse.json({ ok: true });
});
