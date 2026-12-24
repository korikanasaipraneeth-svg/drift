import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { getHealthStatus } from "@backend/services/health.service";

export const GET = withApiHandler(async () => {
  const status = getHealthStatus();
  return NextResponse.json(status);
});
