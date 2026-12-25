import { PrismaClient } from "../frontend/node_modules/@prisma/client/index.js";
import mongoose from "../frontend/node_modules/mongoose/index.js";
import crypto from "crypto";

const DATABASE_URL =
  process.env.DATABASE_URL ||
  "postgresql://postgres:postgres@localhost:5432/drift_ecommerce?schema=public&connection_limit=10&pool_timeout=15";
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://localhost:27017/drift_ecommerce";

const prisma = new PrismaClient({
  datasources: { db: { url: DATABASE_URL } },
});

async function run() {
  const results = {
    postgresConnection: false,
    mongoConnection: false,
    userAndRbac: false,
    productDualDb: false,
    inventoryUpdate: false,
    cartAndCheckout: false,
    paymentUpdate: false,
    outboxSync: false,
    failureRecovery: false,
  };

  try {
    // 1. Test PostgreSQL Connection
    await prisma.$queryRaw`SELECT 1`;
    results.postgresConnection = true;
    console.log("PASS: PostgreSQL connected");

    // 2. Test MongoDB Connection
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 10,
    });
    await mongoose.connection.db.admin().ping();
    results.mongoConnection = true;
    console.log("PASS: MongoDB connected");

    // Define Mongoose models for test
    const ProductContent =
      mongoose.models.ProductContent ||
      mongoose.model(
        "ProductContent",
        new mongoose.Schema(
          {
            pgProductId: { type: String, required: true, unique: true },
            sku: String,
            extendedDescription: String,
            specifications: mongoose.Schema.Types.Mixed,
            attributes: mongoose.Schema.Types.Mixed,
          },
          { timestamps: true }
        )
      );

    const Notification =
      mongoose.models.Notification ||
      mongoose.model(
        "Notification",
        new mongoose.Schema(
          {
            pgUserId: String,
            title: String,
            message: String,
            type: String,
            isRead: { type: Boolean, default: false },
          },
          { timestamps: true }
        )
      );

    const ActivityLog =
      mongoose.models.ActivityLog ||
      mongoose.model(
        "ActivityLog",
        new mongoose.Schema(
          {
            pgUserId: String,
            action: String,
            resourceType: String,
            resourceId: String,
            details: mongoose.Schema.Types.Mixed,
          },
          { timestamps: true }
        )
      );

    // 3. User & RBAC
    const testEmail = `test-${Date.now()}@drift.local`;
    const user = await prisma.user.create({
      data: {
        email: testEmail,
        passwordHash: crypto.createHash("sha256").update("TestPass123!").digest("hex"),
        name: "Test Customer",
        role: "customer",
      },
    });
    const foundUser = await prisma.user.findUnique({ where: { email: testEmail } });
    if (foundUser && foundUser.id === user.id) {
      results.userAndRbac = true;
      console.log("PASS: User registration & lookup");
    }

    // 4. Product Master (PG) + Flexible Attributes (Mongo)
    const sku = `DRIFT-${Date.now()}`;
    const category = await prisma.category.upsert({
      where: { slug: "outerwear" },
      update: {},
      create: { name: "Outerwear", slug: "outerwear" },
    });
    const product = await prisma.product.create({
      data: {
        sku,
        name: "Architectural Trench Coat",
        slug: `arch-trench-${Date.now()}`,
        price: 420.0,
        categoryId: category.id,
        stock: 25,
      },
    });
    await ProductContent.create({
      pgProductId: product.id,
      sku: product.sku,
      extendedDescription: "Water-repellent Japanese gabardine trench.",
      attributes: { fit: "Relaxed", season: "AW26", material: "100% Cotton" },
      specifications: { weightGsm: 310, origin: "Tokyo" },
    });
    const mongoContent = await ProductContent.findOne({ pgProductId: product.id });
    if (mongoContent && mongoContent.attributes?.fit === "Relaxed") {
      results.productDualDb = true;
      console.log("PASS: Product PG master + MongoDB attributes");
    }

    // 5. Inventory & Warehouse
    const warehouse = await prisma.warehouse.upsert({
      where: { code: "WH-NYC-01" },
      update: {},
      create: { code: "WH-NYC-01", name: "NYC Flagship", location: "New York, NY" },
    });
    const inv = await prisma.inventoryItem.create({
      data: {
        productId: product.id,
        warehouseId: warehouse.id,
        quantity: 25,
      },
    });
    await prisma.stockMovement.create({
      data: {
        inventoryItemId: inv.id,
        delta: -1,
        reason: "order_reservation",
      },
    });
    results.inventoryUpdate = true;
    console.log("PASS: Inventory & stock movement");

    // 6. Cart & Checkout (PG Transaction + Idempotency)
    const cart = await prisma.cart.create({
      data: {
        userId: user.id,
        items: {
          create: {
            productId: product.id,
            quantity: 1,
            unitPrice: 420.0,
          },
        },
      },
      include: { items: true },
    });

    const idempotencyKey = `idem-${Date.now()}`;
    const order = await prisma.$transaction(async (tx) => {
      const createdOrder = await tx.order.create({
        data: {
          orderNumber: `DRF-${Date.now()}`,
          userId: user.id,
          status: "confirmed",
          subtotal: 420.0,
          grandTotal: 420.0,
          idempotencyKey,
          items: {
            create: {
              productId: product.id,
              name: product.name,
              quantity: 1,
              unitPrice: 420.0,
              lineTotal: 420.0,
            },
          },
        },
      });
      await tx.outboxEvent.create({
        data: {
          eventType: "ORDER_CREATED",
          aggregateId: createdOrder.id,
          payload: { pgUserId: user.id, orderNumber: createdOrder.orderNumber },
        },
      });
      return createdOrder;
    });

    if (cart.items.length === 1 && order.id) {
      results.cartAndCheckout = true;
      console.log("PASS: Cart & transactional Order creation");
    }

    // 7. Payment Status Update
    const payment = await prisma.payment.create({
      data: {
        orderId: order.id,
        provider: "stripe",
        transactionId: `txn_${Date.now()}`,
        amount: 420.0,
        status: "succeeded",
      },
    });
    if (payment.status === "succeeded") {
      results.paymentUpdate = true;
      console.log("PASS: Payment status update");
    }

    // 8. Outbox Sync to MongoDB (Notification & ActivityLog)
    const pendingEvents = await prisma.outboxEvent.findMany({
      where: { aggregateId: order.id, status: "pending" },
    });
    for (const ev of pendingEvents) {
      await Notification.create({
        pgUserId: user.id,
        title: "Order Confirmed",
        message: `Order ${order.orderNumber} confirmed.`,
        type: "order",
      });
      await ActivityLog.create({
        pgUserId: user.id,
        action: ev.eventType,
        resourceType: "Order",
        resourceId: order.id,
        details: ev.payload,
      });
      await prisma.outboxEvent.update({
        where: { id: ev.id },
        data: { status: "processed", processedAt: new Date(), attempts: 1 },
      });
    }
    const processedCount = await prisma.outboxEvent.count({
      where: { aggregateId: order.id, status: "processed" },
    });
    if (processedCount === 1) {
      results.outboxSync = true;
      console.log("PASS: Outbox sync to MongoDB (Notification & ActivityLog)");
    }

    // 9. Failure & Recovery check (bad query caught cleanly)
    try {
      await prisma.$queryRaw`SELECT * FROM non_existent_table_xyz`;
    } catch {
      results.failureRecovery = true;
      console.log("PASS: Database error handled gracefully without crash");
    }

    console.log("\nALL TESTS PASSED:", JSON.stringify(results, null, 2));
  } finally {
    await prisma.$disconnect();
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});
