import fs from "fs";
import path from "path";

const DB_PATH = fs.existsSync(path.join(process.cwd(), "database"))
  ? path.join(process.cwd(), "database", "db.json")
  : path.resolve(process.cwd(), "..", "database", "db.json");

export const DEFAULT_DB = {
  users: [],
  carts: {},
  orders: [],
  newsletter: [],
  products: [],
  categories: [],
  attributes: [],
  variants: [],
  warehouses: [],
  stockMovements: [],
  payments: [],
  shipments: [],
  returns: [],
  refunds: [],
  coupons: [],
  promotions: [],
  reviews: [],
  wishlists: {},
  addresses: {},
  notifications: [],
  websiteSettings: {
    storeName: "DRIFT Atelier",
    tagline: "Style Begins With You.",
    currency: "USD",
    taxRate: 8.5,
    freeShippingThreshold: 150,
    maintenanceMode: false,
    seoTitle: "DRIFT — Contemporary Luxury & Streetwear",
    seoDescription: "Odoo-powered contemporary fashion eCommerce storefront.",
    featuredCollectionIds: [1, 2],
    bannerTitle: "Autumn / Winter Collection 04",
    bannerSubtitle: "Crafted silhouettes with architectural precision.",
  },
  auditLogs: [],
};

function ensureDb() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2), "utf8");
  }
}

export function readDb() {
  ensureDb();
  try {
    const raw = fs.readFileSync(DB_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_DB,
      ...parsed,
      users: Array.isArray(parsed.users) ? parsed.users : [],
      carts: parsed.carts && typeof parsed.carts === "object" ? parsed.carts : {},
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      newsletter: Array.isArray(parsed.newsletter) ? parsed.newsletter : [],
      products: Array.isArray(parsed.products) ? parsed.products : [],
      categories: Array.isArray(parsed.categories) ? parsed.categories : [],
      attributes: Array.isArray(parsed.attributes) ? parsed.attributes : [],
      variants: Array.isArray(parsed.variants) ? parsed.variants : [],
      warehouses: Array.isArray(parsed.warehouses) ? parsed.warehouses : [],
      stockMovements: Array.isArray(parsed.stockMovements) ? parsed.stockMovements : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      shipments: Array.isArray(parsed.shipments) ? parsed.shipments : [],
      returns: Array.isArray(parsed.returns) ? parsed.returns : [],
      refunds: Array.isArray(parsed.refunds) ? parsed.refunds : [],
      coupons: Array.isArray(parsed.coupons) ? parsed.coupons : [],
      promotions: Array.isArray(parsed.promotions) ? parsed.promotions : [],
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      wishlists: parsed.wishlists && typeof parsed.wishlists === "object" ? parsed.wishlists : {},
      addresses: parsed.addresses && typeof parsed.addresses === "object" ? parsed.addresses : {},
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      websiteSettings:
        parsed.websiteSettings && typeof parsed.websiteSettings === "object"
          ? { ...DEFAULT_DB.websiteSettings, ...parsed.websiteSettings }
          : DEFAULT_DB.websiteSettings,
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
    };
  } catch {
    return { ...DEFAULT_DB };
  }
}

export function writeDb(data) {
  ensureDb();
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmpPath, DB_PATH);
}
