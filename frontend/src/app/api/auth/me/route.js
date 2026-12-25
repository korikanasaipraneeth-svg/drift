import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { getCurrentUser } from "@backend/services/auth.service";

export const dynamic = "force-dynamic";

export const GET = withApiHandler(async () => {
  const user = getCurrentUser();
  return NextResponse.json({ user }, { status: 200 });
});
