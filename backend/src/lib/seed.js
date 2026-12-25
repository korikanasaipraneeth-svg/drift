import crypto from "crypto";
import { readDb, writeDb } from "@backend/lib/db";
import { hashPassword } from "@backend/lib/auth";
import { ROLES } from "@backend/lib/rbac";

const SEED_USERS = [
  { id: "usr-admin-1", name: "Elena Vance", email: "admin@drift.studio", role: ROLES.ADMIN },
  { id: "usr-store-1", name: "Marcus Sterling", email: "store@drift.studio", role: ROLES.STORE_ADMIN },
  { id: "usr-prod-1", name: "Aria Chen", email: "product@drift.studio", role: ROLES.PRODUCT_MANAGER },
  { id: "usr-inv-1", name: "Devon Brooks", email: "inventory@drift.studio", role: ROLES.INVENTORY_MANAGER },
  { id: "usr-sales-1", name: "Liam Mercer", email: "sales@drift.studio", role: ROLES.SALES_MANAGER },
  { id: "usr-order-1", name: "Noah Patel", email: "order@drift.studio", role: ROLES.ORDER_MANAGER },
  { id: "usr-supp-1", name: "Chloe Kim", email: "support@drift.studio", role: ROLES.CUSTOMER_SUPPORT },
  { id: "usr-mkt-1", name: "Sofia Rossi", email: "marketing@drift.studio", role: ROLES.MARKETING_MANAGER },
  { id: "usr-acc-1", name: "Julian Wright", email: "accountant@drift.studio", role: ROLES.ACCOUNTANT },
  { id: "usr-cust-1", name: "Avery Laurent", email: "customer@drift.studio", role: ROLES.CUSTOMER },
  { id: "usr-cust-2", name: "lucas.moreau@example.com", email: "lucas.moreau@example.com", role: ROLES.CUSTOMER },
];

export function ensureSeeded() {
  const db = readDb();
  let changed = false;

  if (db.users.length === 0) {
    const defaultHash = hashPassword("Password123!");
    db.users = SEED_USERS.map((u) => ({
      ...u,
      passwordHash: defaultHash,
      phone: "+1 (555) 234-8910",
      status: "active",
      createdAt: "2026-01-15T10:00:00.000Z",
    }));
    changed = true;
  }

  if (db.categories.length === 0) {
    db.categories = [
      { id: "cat-1", name: "Women's", slug: "womens", parentId: null, status: "active", description: "Contemporary women's silhouettes", seoTitle: "Women's Collection | DRIFT" },
      { id: "cat-2", name: "Men's", slug: "mens", parentId: null, status: "active", description: "Architectural menswear essentials", seoTitle: "Men's Collection | DRIFT" },
      { id: "cat-3", name: "Sweatshirts", slug: "sweatshirts", parentId: "cat-1", status: "active", description: "Heavyweight fleece & cropped sweatshirts", seoTitle: "Sweatshirts | DRIFT" },
      { id: "cat-4", name: "Trousers", slug: "trousers", parentId: "cat-1", status: "active", description: "Wide-leg and tailored trousers", seoTitle: "Trousers | DRIFT" },
      { id: "cat-5", name: "Outerwear", slug: "outerwear", parentId: "cat-2", status: "active", description: "Structured coats and technical jackets", seoTitle: "Outerwear | DRIFT" },
    ];
    changed = true;
  }

  if (db.attributes.length === 0) {
    db.attributes = [
      { id: "attr-1", name: "Size", values: ["XS", "S", "M", "L", "XL"] },
      { id: "attr-2", name: "Colour", values: ["Crimson Red", "Rust", "Obsidian Black", "Ivory", "Emerald"] },
      { id: "attr-3", name: "Material", values: ["Organic Cotton", "Heavyweight Fleece", "Technical Wool", "Ripstop Nylon"] },
    ];
    changed = true;
  }

  if (db.warehouses.length === 0) {
    db.warehouses = [
      { id: "wh-1", name: "Main Atelier Warehouse", code: "WH-NYC-01", location: "New York, NY", capacity: 10000, status: "active" },
      { id: "wh-2", name: "West Coast Fulfillment", code: "WH-LAX-02", location: "Los Angeles, CA", capacity: 6500, status: "active" },
    ];
    changed = true;
  }

  if (db.products.length === 0) {
    db.products = [
      {
        id: "prod-101",
        sku: "DRF-W-SWT-101",
        barcode: "890123456101",
        name: "Red Floral Cropped Sweatshirt",
        categoryId: "cat-3",
        category: "Sweatshirts",
        brand: "DRIFT Atelier",
        regularPrice: 88.0,
        salePrice: 78.0,
        taxRate: 8.5,
        stockQty: 42,
        reservedQty: 4,
        reorderLevel: 10,
        weight: 0.45,
        dimensions: "32x28x5 cm",
        published: true,
        featured: true,
        image: "/images/products/red-floral-sweatshirt.jpg",
        description: "Cropped crimson fleece sweatshirt featuring white daisy floral detailing along both sleeves.",
        seoTitle: "Red Floral Cropped Sweatshirt | DRIFT",
        createdAt: "2026-02-01T09:00:00.000Z",
      },
      {
        id: "prod-102",
        sku: "DRF-W-TRS-102",
        barcode: "890123456102",
        name: "Rust Wide-Leg Cargo Trousers",
        categoryId: "cat-4",
        category: "Trousers",
        brand: "DRIFT Atelier",
        regularPrice: 125.0,
        salePrice: 112.0,
        taxRate: 8.5,
        stockQty: 28,
        reservedQty: 2,
        reorderLevel: 8,
        weight: 0.62,
        dimensions: "38x30x6 cm",
        published: true,
        featured: true,
        image: "/images/products/rust-cargo-trousers.jpg",
        description: "Relaxed wide-leg cargo trousers in garment-dyed rust cotton twill.",
        seoTitle: "Rust Wide-Leg Cargo Trousers | DRIFT",
        createdAt: "2026-02-03T09:00:00.000Z",
      },
      {
        id: "prod-103",
        sku: "DRF-M-OUT-103",
        barcode: "890123456103",
        name: "Obsidian Technical Trench Coat",
        categoryId: "cat-5",
        category: "Outerwear",
        brand: "DRIFT Atelier",
        regularPrice: 290.0,
        salePrice: 265.0,
        taxRate: 8.5,
        stockQty: 7,
        reservedQty: 2,
        reorderLevel: 10,
        weight: 1.15,
        dimensions: "55x40x10 cm",
        published: true,
        featured: true,
        image: "/images/products/obsidian-trench.jpg",
        description: "Water-repellent architectural trench coat with concealed placket.",
        seoTitle: "Obsidian Technical Trench Coat | DRIFT",
        createdAt: "2026-02-05T09:00:00.000Z",
      },
      {
        id: "prod-104",
        sku: "DRF-M-SWT-104",
        barcode: "890123456104",
        name: "Ivory Heavyweight Hoodie",
        categoryId: "cat-3",
        category: "Sweatshirts",
        brand: "DRIFT Atelier",
        regularPrice: 110.0,
        salePrice: 95.0,
        taxRate: 8.5,
        stockQty: 0,
        reservedQty: 0,
        reorderLevel: 12,
        weight: 0.72,
        dimensions: "35x30x7 cm",
        published: false,
        featured: false,
        image: "/images/products/ivory-hoodie.jpg",
        description: "500gsm organic French terry hoodie with dropped shoulders.",
        seoTitle: "Ivory Heavyweight Hoodie | DRIFT",
        createdAt: "2026-02-10T09:00:00.000Z",
      },
    ];
    changed = true;
  }

  if (db.variants.length === 0) {
    db.variants = [
      { id: "var-1", productId: "prod-101", sku: "DRF-W-SWT-101-S-RED", size: "S", colour: "Crimson Red", material: "Heavyweight Fleece", price: 78.0, stockQty: 14 },
      { id: "var-2", productId: "prod-101", sku: "DRF-W-SWT-101-M-RED", size: "M", colour: "Crimson Red", material: "Heavyweight Fleece", price: 78.0, stockQty: 18 },
      { id: "var-3", productId: "prod-102", sku: "DRF-W-TRS-102-M-RST", size: "M", colour: "Rust", material: "Organic Cotton", price: 112.0, stockQty: 16 },
      { id: "var-4", productId: "prod-103", sku: "DRF-M-OUT-103-L-BLK", size: "L", colour: "Obsidian Black", material: "Technical Wool", price: 265.0, stockQty: 7 },
    ];
    changed = true;
  }

  if (db.orders.length === 0) {
    db.orders = [
      {
        id: "ORD-2026-1001",
        customerId: "usr-cust-1",
        customerName: "Avery Laurent",
        customerEmail: "customer@drift.studio",
        status: "delivered",
        paymentStatus: "paid",
        deliveryStatus: "delivered",
        subtotal: 190.0,
        discount: 0,
        tax: 16.15,
        shippingFee: 0,
        total: 206.15,
        items: [
          { productId: "prod-101", name: "Red Floral Cropped Sweatshirt", sku: "DRF-W-SWT-101-M-RED", qty: 1, price: 78.0, variant: "M / Crimson Red" },
          { productId: "prod-102", name: "Rust Wide-Leg Cargo Trousers", sku: "DRF-W-TRS-102-M-RST", qty: 1, price: 112.0, variant: "M / Rust" },
        ],
        shippingAddress: { line1: "412 Mercer St, Apt 4B", city: "New York", state: "NY", postalCode: "10013", country: "US" },
        createdAt: "2026-12-10T14:22:00.000Z",
        updatedAt: "2026-12-14T16:40:00.000Z",
      },
      {
        id: "ORD-2026-1002",
        customerId: "usr-cust-1",
        customerName: "Avery Laurent",
        customerEmail: "customer@drift.studio",
        status: "processing",
        paymentStatus: "paid",
        deliveryStatus: "packed",
        subtotal: 265.0,
        discount: 26.5,
        tax: 20.27,
        shippingFee: 0,
        total: 258.77,
        items: [
          { productId: "prod-103", name: "Obsidian Technical Trench Coat", sku: "DRF-M-OUT-103-L-BLK", qty: 1, price: 265.0, variant: "L / Obsidian Black" },
        ],
        shippingAddress: { line1: "412 Mercer St, Apt 4B", city: "New York", state: "NY", postalCode: "10013", country: "US" },
        createdAt: "2026-12-20T11:05:00.000Z",
        updatedAt: "2026-12-21T09:15:00.000Z",
      },
      {
        id: "ORD-2026-1003",
        customerId: "usr-cust-2",
        customerName: "Lucas Moreau",
        customerEmail: "lucas.moreau@example.com",
        status: "pending",
        paymentStatus: "pending",
        deliveryStatus: "pending",
        subtotal: 78.0,
        discount: 0,
        tax: 6.63,
        shippingFee: 12.0,
        total: 96.63,
        items: [
          { productId: "prod-101", name: "Red Floral Cropped Sweatshirt", sku: "DRF-W-SWT-101-S-RED", qty: 1, price: 78.0, variant: "S / Crimson Red" },
        ],
        shippingAddress: { line1: "88 Rue de Rivoli", city: "Paris", state: "IDF", postalCode: "75004", country: "FR" },
        createdAt: "2026-12-23T18:30:00.000Z",
        updatedAt: "2026-12-23T18:30:00.000Z",
      },
    ];
    changed = true;
  }

  if (db.payments.length === 0) {
    db.payments = [
      { id: "PAY-9001", orderId: "ORD-2026-1001", customerId: "usr-cust-1", provider: "Stripe", method: "Visa •••• 4242", amount: 206.15, status: "succeeded", createdAt: "2026-12-10T14:22:10.000Z" },
      { id: "PAY-9002", orderId: "ORD-2026-1002", customerId: "usr-cust-1", provider: "Stripe", method: "Apple Pay", amount: 258.77, status: "succeeded", createdAt: "2026-12-20T11:05:12.000Z" },
      { id: "PAY-9003", orderId: "ORD-2026-1003", customerId: "usr-cust-2", provider: "PayPal", method: "PayPal Wallet", amount: 96.63, status: "pending", createdAt: "2026-12-23T18:30:05.000Z" },
    ];
    changed = true;
  }

  if (db.shipments.length === 0) {
    db.shipments = [
      { id: "SHP-5001", orderId: "ORD-2026-1001", carrier: "DHL Express", trackingNumber: "DHL-9948120341", status: "delivered", cost: 0, shippedAt: "2026-12-11T10:00:00.000Z", deliveredAt: "2026-12-14T16:40:00.000Z" },
      { id: "SHP-5002", orderId: "ORD-2026-1002", carrier: "FedEx Priority", trackingNumber: "FDX-7712093412", status: "packed", cost: 0, shippedAt: null, deliveredAt: null },
    ];
    changed = true;
  }

  if (db.returns.length === 0) {
    db.returns = [
      { id: "RET-3001", orderId: "ORD-2026-1001", customerId: "usr-cust-1", productId: "prod-101", productName: "Red Floral Cropped Sweatshirt", reason: "Size runs slightly small", status: "requested", refundAmount: 78.0, createdAt: "2026-12-22T12:00:00.000Z" },
    ];
    changed = true;
  }

  if (db.refunds.length === 0) {
    db.refunds = [
      { id: "REF-4001", returnId: "RET-3001", orderId: "ORD-2026-1001", customerId: "usr-cust-1", amount: 78.0, status: "pending", method: "Original Payment Method", createdAt: "2026-12-22T12:05:00.000Z" },
    ];
    changed = true;
  }

  if (db.coupons.length === 0) {
    db.coupons = [
      { id: "CPN-1", code: "ATELIER10", type: "percentage", value: 10, minOrder: 100, usageLimit: 500, usedCount: 42, expiresAt: "2027-03-31", status: "active" },
      { id: "CPN-2", code: "WELCOME25", type: "fixed", value: 25, minOrder: 150, usageLimit: 200, usedCount: 19, expiresAt: "2027-06-30", status: "active" },
    ];
    changed = true;
  }

  if (db.promotions.length === 0) {
    db.promotions = [
      { id: "PRM-1", name: "Winter Atelier Showcase", discountType: "percentage", discountValue: 15, targetCategory: "Outerwear", status: "active", startDate: "2026-12-01", endDate: "2027-01-15" },
    ];
    changed = true;
  }

  if (db.reviews.length === 0) {
    db.reviews = [
      { id: "REV-1", productId: "prod-101", productName: "Red Floral Cropped Sweatshirt", customerId: "usr-cust-1", customerName: "Avery Laurent", rating: 5, comment: "Exceptional heavyweight fleece and crisp embroidery.", status: "published", createdAt: "2026-12-16T10:00:00.000Z" },
    ];
    changed = true;
  }

  if (db.stockMovements.length === 0) {
    db.stockMovements = [
      { id: "MOV-1", productId: "prod-101", productName: "Red Floral Cropped Sweatshirt", warehouseId: "wh-1", type: "in", qty: 50, reference: "PO-2026-01", createdAt: "2026-11-20T09:00:00.000Z" },
      { id: "MOV-2", productId: "prod-101", productName: "Red Floral Cropped Sweatshirt", warehouseId: "wh-1", type: "out", qty: 8, reference: "ORD-2026-1001", createdAt: "2026-12-10T14:25:00.000Z" },
    ];
    changed = true;
  }

  if (Object.keys(db.wishlists).length === 0) {
    db.wishlists = { "usr-cust-1": ["prod-103", "prod-102"] };
    changed = true;
  }

  if (Object.keys(db.addresses).length === 0) {
    db.addresses = {
      "usr-cust-1": [
        { id: "addr-1", label: "Home Atelier", line1: "412 Mercer St, Apt 4B", city: "New York", state: "NY", postalCode: "10013", country: "US", isDefault: true, isBilling: true },
      ],
    };
    changed = true;
  }

  if (db.notifications.length === 0) {
    db.notifications = [
      { id: "not-1", userId: "usr-cust-1", title: "Order ORD-2026-1002 Packed", message: "Your Obsidian Technical Trench Coat is packed and awaiting carrier pickup.", read: false, createdAt: "2026-12-21T09:15:00.000Z" },
      { id: "not-2", userId: "usr-admin-1", title: "Low Stock Alert", message: "Obsidian Technical Trench Coat (DRF-M-OUT-103) has only 7 units left.", read: false, createdAt: "2026-12-22T08:00:00.000Z" },
    ];
    changed = true;
  }

  if (db.auditLogs.length === 0) {
    db.auditLogs = [
      { id: crypto.randomUUID(), actorId: "usr-admin-1", actorRole: "admin", action: "SYSTEM_SEED", entity: "database", details: "Initialized Odoo-inspired eCommerce dataset", createdAt: new Date().toISOString() },
    ];
    changed = true;
  }

  if (changed) {
    writeDb(db);
  }
  return db;
}
