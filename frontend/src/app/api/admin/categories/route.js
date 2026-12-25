import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { requirePermission } from "@backend/lib/rbac";
import { listEntity, createCategory } from "@backend/services/ecommerce.service";

export const GET = withApiHandler(async () => {
  requirePermission("categories:read");
  return NextResponse.json({ categories: listEntity("categories") });
});

export const POST = withApiHandler(async (request) => {
  const user = requirePermission("categories:write");
  const body = await request.json();
  const category = createCategory(body, user);
  return NextResponse.json({ category }, { status: 201 });
});
