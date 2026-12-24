import { NextResponse } from "next/server";
import { withApiHandler } from "@/middleware/api-handler";
import { getHealthStatus } from "@/services/health.service";

export const GET = withApiHandler(async () => {
  const status = getHealthStatus();
  return NextResponse.json(status);
});
