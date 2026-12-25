import { NextResponse } from "next/server";
import { withApiHandler } from "@backend/middleware/api-handler";
import { requirePermission } from "@backend/lib/rbac";
import { listEntity, createProduct, updateProduct, deleteProduct } from "@backend/services/ecommerce.service";

export const GET = withApiHandler(async () => {
  requirePermission("products:read");
  return NextResponse.json({ products: listEntity("products") });
});

export const POST = withApiHandler(async (request) => {
  const user = requirePermission("products:write");
  const body = await request.json();
  const product = createProduct(body, user);
  return NextResponse.json({ product }, { status: 201 });
});

export const PATCH = withApiHandler(async (request) => {
  const user = requirePermission("products:write");
  const body = await request.json();
  const product = updateProduct(body.id, body, user);
  return NextResponse.json({ product });
});

export const DELETE = withApiHandler(async (request) => {
  const user = requirePermission("products:write");
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const result = deleteProduct(id, user);
  return NextResponse.json(result);
});
