import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { requirePermission } from "@backend/lib/rbac";
import { listEntity, updateWebsiteSettings } from "@backend/services/ecommerce.service";

export const GET = withApiHandler(async () => {
  requirePermission("settings:read");
  return NextResponse.json({ websiteSettings: listEntity("websiteSettings") });
});

export const PATCH = withApiHandler(async (request) => {
  const user = requirePermission("settings:write");
  const body = await request.json();
  const websiteSettings = updateWebsiteSettings(body, user);
  return NextResponse.json({ websiteSettings });
});
