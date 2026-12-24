import { NextResponse } from "next/server";
import { withApiHandler } from "@/middleware/api-handler";
import { getCurrentUser } from "@/services/auth.service";

export const GET = withApiHandler(async () => {
  const user = getCurrentUser();
  return NextResponse.json({ user }, { status: 200 });
});
