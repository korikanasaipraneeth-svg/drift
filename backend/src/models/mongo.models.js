import mongoose from "mongoose";

const ProductContentSchema = new mongoose.Schema(
  {
    pgProductId: { type: String, required: true, unique: true, index: true },
    sku: { type: String, required: true, index: true },
    extendedDescription: { type: String, default: "" },
    specifications: { type: mongoose.Schema.Types.Mixed, default: {} },
    attributes: { type: mongoose.Schema.Types.Mixed, default: {} },
    dynamicContent: { type: mongoose.Schema.Types.Mixed, default: {} },
    mediaGallery: { type: [String], default: [] },
  },
  { timestamps: true }
);

const NotificationSchema = new mongoose.Schema(
  {
    pgUserId: { type: String, index: true },
    targetRole: { type: String, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: { type: String, default: "info" },
    isRead: { type: Boolean, default: false, index: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

const ActivityLogSchema = new mongoose.Schema(
  {
    pgUserId: { type: String, index: true },
    actorEmail: { type: String, index: true },
    action: { type: String, required: true, index: true },
    resourceType: { type: String, required: true },
    resourceId: { type: String },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
    ipAddress: { type: String },
  },
  { timestamps: true }
);

const AuditEventSchema = new mongoose.Schema(
  {
    pgUserId: { type: String, index: true },
    eventType: { type: String, required: true, index: true },
    severity: { type: String, default: "info" },
    entityType: { type: String, required: true },
    entityId: { type: String },
    beforeState: { type: mongoose.Schema.Types.Mixed },
    afterState: { type: mongoose.Schema.Types.Mixed },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

const AppMetadataSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    namespace: { type: String, default: "global", index: true },
    value: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export const ProductContent =
  mongoose.models.ProductContent || mongoose.model("ProductContent", ProductContentSchema);

export const Notification =
  mongoose.models.Notification || mongoose.model("Notification", NotificationSchema);

export const ActivityLog =
  mongoose.models.ActivityLog || mongoose.model("ActivityLog", ActivityLogSchema);

export const AuditEvent =
  mongoose.models.AuditEvent || mongoose.model("AuditEvent", AuditEventSchema);

export const AppMetadata =
  mongoose.models.AppMetadata || mongoose.model("AppMetadata", AppMetadataSchema);
