import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { requirePermission } from "@backend/lib/rbac";
import { listEntity, processReturn } from "@backend/services/ecommerce.service";

export const GET = withApiHandler(async () => {
  requirePermission("returns:read");
  return NextResponse.json({
    returns: listEntity("returns"),
    refunds: listEntity("refunds"),
  });
});

export const PATCH = withApiHandler(async (request) => {
  const user = requirePermission("returns:write");
  const body = await request.json();
  const ret = processReturn(body.returnId, body.action, user);
  return NextResponse.json({ returnRequest: ret });
});
