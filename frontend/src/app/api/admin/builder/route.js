import { NextResponse } from "next/server";
import { withApiHandler, AppError } from "@backend/middleware/api-handler";
import { requirePermission } from "@backend/lib/rbac";
import { ensureSeeded } from "@backend/lib/seed";
import { writeDb } from "@backend/lib/db";
import { ensureEnterpriseCollections } from "@backend/services/enterprise-admin.service";

export const GET = withApiHandler(async () => {
  requirePermission("settings:read");
  const db = ensureEnterpriseCollections(ensureSeeded());
  return NextResponse.json({ pages: db.builderPages || [] });
});

export const POST = withApiHandler(async (request) => {
  requirePermission("settings:write");
  const db = ensureEnterpriseCollections(ensureSeeded());
  const body = await request.json();

  if (!body.slug || !body.title) {
    throw new AppError("Page slug and title are required", 400, "VALIDATION_ERROR");
  }

  const slug = String(body.slug).trim().toLowerCase().replace(/[^a-z0-9-/]/g, "");
  const sections = Array.isArray(body.sections) ? body.sections : [];
  let page = (db.builderPages || []).find((p) => p.slug === slug);

  if (page) {
    page.title = String(body.title).trim();
    page.sections = sections;
    page.status = body.status === "published" ? "published" : "draft";
    page.version = (page.version || 1) + 1;
    page.updatedAt = new Date().toISOString();
  } else {
    page = {
      id: `pg-${Date.now()}`,
      slug,
      title: String(body.title).trim(),
      sections,
      status: body.status === "published" ? "published" : "draft",
      version: 1,
      updatedAt: new Date().toISOString(),
    };
    db.builderPages.unshift(page);
  }

  writeDb(db);
  return NextResponse.json({ page }, { status: 201 });
});
