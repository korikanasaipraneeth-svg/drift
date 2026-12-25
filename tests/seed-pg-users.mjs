import { PrismaClient } from "../frontend/node_modules/@prisma/client/index.js";
import crypto from "crypto";

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

const DATABASE_URL =
  process.env.DATABASE_URL ||
  "postgresql://postgres:postgres@localhost:5432/drift_ecommerce?schema=public&connection_limit=10&pool_timeout=15";

const prisma = new PrismaClient({
  datasources: { db: { url: DATABASE_URL } },
});

const SEED_USERS = [
  { id: "usr-admin-1", name: "Elena Vance", email: "admin@drift.studio", role: "admin" },
  { id: "usr-store-1", name: "Marcus Sterling", email: "store@drift.studio", role: "store_admin" },
  { id: "usr-prod-1", name: "Aria Chen", email: "product@drift.studio", role: "product_manager" },
  { id: "usr-inv-1", name: "Devon Brooks", email: "inventory@drift.studio", role: "inventory_manager" },
  { id: "usr-sales-1", name: "Liam Mercer", email: "sales@drift.studio", role: "sales_manager" },
  { id: "usr-order-1", name: "Noah Patel", email: "order@drift.studio", role: "order_manager" },
  { id: "usr-supp-1", name: "Chloe Kim", email: "support@drift.studio", role: "customer_support" },
  { id: "usr-mkt-1", name: "Sofia Rossi", email: "marketing@drift.studio", role: "marketing_manager" },
  { id: "usr-acc-1", name: "Julian Wright", email: "accountant@drift.studio", role: "accountant" },
  { id: "usr-cust-1", name: "Avery Laurent", email: "customer@drift.studio", role: "customer" },
  { id: "usr-cust-2", name: "Lucas Moreau", email: "lucas.moreau@example.com", role: "customer" },
];

async function main() {
  const passwordHash = hashPassword("Password123!");
  for (const u of SEED_USERS) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, passwordHash, isActive: true },
      create: {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        passwordHash,
        isActive: true,
      },
    });
  }
  console.log(`Seeded ${SEED_USERS.length} users into PostgreSQL.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
