import { NextResponse } from "next/server";
import { withApiHandler } from "@/middleware/api-handler";
import { logoutUser } from "@/services/auth.service";

export const POST = withApiHandler(async () => {
  logoutUser();
  return NextResponse.json({ ok: true });
});
