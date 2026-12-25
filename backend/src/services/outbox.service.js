import { prisma } from "@backend/lib/prisma";
import { connectMongoDB } from "@backend/lib/mongodb";
import {
  ActivityLog,
  AuditEvent,
  Notification,
  ProductContent,
} from "@backend/models/mongo.models";

export async function recordOutboxEvent(eventType, aggregateId, payload, tx = prisma) {
  return tx.outboxEvent.create({
    data: {
      eventType,
      aggregateId: String(aggregateId),
      payload,
      status: "pending",
    },
  });
}

async function dispatchToMongo(event) {
  await connectMongoDB();
  const payload = event.payload || {};

  switch (event.eventType) {
    case "PRODUCT_UPSERTED": {
      await ProductContent.findOneAndUpdate(
        { pgProductId: event.aggregateId },
        {
          $set: {
            pgProductId: event.aggregateId,
            sku: payload.sku || event.aggregateId,
            extendedDescription: payload.extendedDescription || "",
            specifications: payload.specifications || {},
            attributes: payload.attributes || {},
            dynamicContent: payload.dynamicContent || {},
            mediaGallery: payload.mediaGallery || [],
          },
        },
        { upsert: true, new: true }
      );
      break;
    }
    case "NOTIFICATION_CREATED": {
      await Notification.create({
        pgUserId: payload.pgUserId || null,
        targetRole: payload.targetRole || null,
        title: payload.title || "System Notification",
        message: payload.message || "",
        type: payload.type || "info",
        metadata: { outboxEventId: event.id, ...(payload.metadata || {}) },
      });
      break;
    }
    case "AUDIT_EVENT": {
      await AuditEvent.create({
        pgUserId: payload.pgUserId || null,
        eventType: payload.action || event.eventType,
        severity: payload.severity || "info",
        entityType: payload.entityType || "Unknown",
        entityId: event.aggregateId,
        beforeState: payload.beforeState || null,
        afterState: payload.afterState || null,
        metadata: { outboxEventId: event.id, ...(payload.metadata || {}) },
      });
      break;
    }
    default: {
      await ActivityLog.create({
        pgUserId: payload.pgUserId || null,
        actorEmail: payload.actorEmail || null,
        action: event.eventType,
        resourceType: payload.resourceType || "System",
        resourceId: event.aggregateId,
        details: payload,
      });
      break;
    }
  }
}

export async function processPendingOutboxEvents(limit = 25) {
  const pending = await prisma.outboxEvent.findMany({
    where: { status: { in: ["pending", "failed"] }, attempts: { lt: 5 } },
    orderBy: { createdAt: "asc" },
    take: limit,
  });

  const results = { processed: 0, failed: 0 };

  for (const event of pending) {
    try {
      await dispatchToMongo(event);
      await prisma.outboxEvent.update({
        where: { id: event.id },
        data: {
          status: "processed",
          processedAt: new Date(),
          attempts: { increment: 1 },
          lastError: null,
        },
      });
      results.processed += 1;
    } catch (error) {
      await prisma.outboxEvent.update({
        where: { id: event.id },
        data: {
          status: "failed",
          attempts: { increment: 1 },
          lastError: error instanceof Error ? error.message : "Unknown dispatch error",
        },
      });
      results.failed += 1;
    }
  }

  return results;
}
