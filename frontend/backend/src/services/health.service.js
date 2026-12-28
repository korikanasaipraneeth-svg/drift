import { checkPostgresHealth, prisma } from "@backend/lib/prisma";
import { checkMongoHealth } from "@backend/lib/mongodb";

export async function getHealthStatus() {
  const [pg, mongo] = await Promise.all([
    checkPostgresHealth(),
    checkMongoHealth(),
  ]);

  let usersCount = 0;
  let ordersCount = 0;
  if (pg.status === "connected") {
    try {
      [usersCount, ordersCount] = await Promise.all([
        prisma.user.count(),
        prisma.order.count(),
      ]);
    } catch {
      // Ignore count errors if tables aren't migrated yet
    }
  }

  const allHealthy = pg.status === "connected" && mongo.status === "connected";

  return {
    status: allHealthy ? "ok" : "degraded",
    timestamp: new Date().toISOString(),
    databases: {
      postgresql: pg,
      mongodb: mongo,
    },
    usersCount,
    ordersCount,
  };
}
