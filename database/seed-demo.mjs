import fs from "fs";
import path from "path";
import crypto from "crypto";

const DB_PATH = path.resolve(process.cwd(), "database", "db.json");

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

const CATEGORIES = [
  { id: "cat-1", name: "Women's", slug: "womens", parentId: null, status: "active", description: "Contemporary women's silhouettes" },
  { id: "cat-2", name: "Men's", slug: "mens", parentId: null, status: "active", description: "Architectural menswear essentials" },
  { id: "cat-3", name: "Sweatshirts", slug: "sweatshirts", parentId: "cat-1", status: "active", description: "Heavyweight fleece & cropped sweatshirts" },
  { id: "cat-4", name: "Trousers", slug: "trousers", parentId: "cat-1", status: "active", description: "Wide-leg and tailored trousers" },
  { id: "cat-5", name: "Outerwear", slug: "outerwear", parentId: "cat-2", status: "active", description: "Structured coats and technical jackets" },
  { id: "cat-6", name: "Electronics", slug: "electronics", parentId: null, status: "active", description: "Flagship smartphones, laptops, and audio" },
  { id: "cat-7", name: "Smartphones", slug: "smartphones", parentId: "cat-6", status: "active", description: "Next-generation mobile devices" },
  { id: "cat-8", name: "Laptops", slug: "laptops", parentId: "cat-6", status: "active", description: "High-performance ultrabooks and workstations" },
  { id: "cat-9", name: "Footwear", slug: "footwear", parentId: null, status: "active", description: "Running sneakers, leather shoes, and boots" },
  { id: "cat-10", name: "Home & Living", slug: "home-living", parentId: null, status: "active", description: "Minimalist lighting, furniture, and decor" },
  { id: "cat-11", name: "Beauty & Personal Care", slug: "beauty", parentId: null, status: "active", description: "Skincare essentials, fragrances, and grooming" },
  { id: "cat-12", name: "Accessories", slug: "accessories", parentId: null, status: "active", description: "Watches, bags, and everyday carry" },
];

const IMAGE_POOL = {
  electronics: [
    "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=800&q=80",
  ],
  fashion: [
    "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=800&q=80",
  ],
  footwear: [
    "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=800&q=80",
  ],
  home: [
    "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1580480055273-228ff5388ef8?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80",
  ],
  beauty: [
    "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=800&q=80",
  ],
};

const PRODUCT_TEMPLATES = [
  ["DRIFT Pro Smartphone 16", "Smartphones", "cat-7", "DRIFT Tech", 999, 899, "electronics"],
  ["Galaxy Apex S25", "Smartphones", "cat-7", "Samsung", 949, 879, "electronics"],
  ["Studio ANC Wireless Headphones", "Electronics", "cat-6", "Sony", 399, 349, "electronics"],
  ["Acoustic Pods Pro", "Electronics", "cat-6", "DRIFT Audio", 249, 219, "electronics"],
  ["Pulse Bluetooth Speaker", "Electronics", "cat-6", "JBL", 149, 129, "electronics"],
  ["Ultrabook Pro 14", "Laptops", "cat-8", "Dell", 1299, 1149, "electronics"],
  ["Precision Wireless Mouse", "Electronics", "cat-6", "Logitech", 99, 84, "electronics"],
  ["Vision 4K OLED Display", "Electronics", "cat-6", "Samsung", 1499, 1349, "electronics"],
  ["Classic Organic Cotton Tee", "Men's", "cat-2", "DRIFT Atelier", 45, 38, "fashion"],
  ["Heavyweight Oversized Hoodie", "Sweatshirts", "cat-3", "DRIFT Atelier", 110, 95, "fashion"],
  ["Selvedge Denim Jeans", "Trousers", "cat-4", "DRIFT Atelier", 140, 118, "fashion"],
  ["Tailored Poplin Office Shirt", "Men's", "cat-2", "DRIFT Atelier", 95, 82, "fashion"],
  ["Linen Summer Midi Dress", "Women's", "cat-1", "DRIFT Atelier", 135, 115, "fashion"],
  ["Architectural Wool Overcoat", "Outerwear", "cat-5", "DRIFT Atelier", 320, 279, "fashion"],
  ["Velocity Running Sneakers", "Footwear", "cat-9", "DRIFT Footwear", 160, 139, "footwear"],
  ["Minimalist White Court Shoes", "Footwear", "cat-9", "DRIFT Footwear", 130, 110, "footwear"],
  ["Full-Grain Leather Derby", "Footwear", "cat-9", "DRIFT Footwear", 220, 189, "footwear"],
  ["Aero Training Sneakers", "Footwear", "cat-9", "DRIFT Footwear", 145, 125, "footwear"],
  ["Matte Brass Table Lamp", "Home & Living", "cat-10", "DRIFT Living", 120, 98, "home"],
  ["Ergonomic Mesh Office Chair", "Home & Living", "cat-10", "DRIFT Living", 380, 329, "home"],
  ["400TC Egyptian Cotton Bedsheet", "Home & Living", "cat-10", "DRIFT Living", 150, 128, "home"],
  ["Minimalist Steel Wall Clock", "Home & Living", "cat-10", "DRIFT Living", 75, 62, "home"],
  ["Modular Kitchen Storage Set", "Home & Living", "cat-10", "DRIFT Living", 85, 72, "home"],
  ["Barrier Repair Skincare Kit", "Beauty & Personal Care", "cat-11", "DRIFT Botanics", 95, 79, "beauty"],
  ["Hydrating Ceramide Moisturizer", "Beauty & Personal Care", "cat-11", "DRIFT Botanics", 48, 42, "beauty"],
  ["Botanical Hair Care Duo", "Beauty & Personal Care", "cat-11", "DRIFT Botanics", 64, 54, "beauty"],
  ["Noir Cedar Eau de Parfum", "Beauty & Personal Care", "cat-11", "DRIFT Botanics", 135, 115, "beauty"],
  ["Chronograph Steel Watch", "Accessories", "cat-12", "DRIFT Atelier", 280, 245, "electronics"],
  ["Full-Grain Leather Tote", "Accessories", "cat-12", "DRIFT Atelier", 240, 205, "fashion"],
  ["Polarized Acetate Sunglasses", "Accessories", "cat-12", "DRIFT Atelier", 155, 132, "fashion"],
];

function slugify(str) {
  return str.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function run() {
  const db = JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
  const existingSkus = new Set(db.products.map((p) => p.sku));
  const existingCatIds = new Set(db.categories.map((c) => c.id));
  const existingEmails = new Set(db.users.map((u) => u.email.toLowerCase()));

  // 1. Categories (12 total)
  for (const cat of CATEGORIES) {
    if (!existingCatIds.has(cat.id)) {
      db.categories.push(cat);
      existingCatIds.add(cat.id);
    }
  }

  // 2. 60+ Products (generate 2 editions per template = 60 new products)
  let prodCounter = 200;
  for (const edition of ["Edition I", "Edition II"]) {
    for (let i = 0; i < PRODUCT_TEMPLATES.length; i++) {
      const [baseName, catName, catId, brand, reg, sale, imgKey] = PRODUCT_TEMPLATES[i];
      prodCounter += 1;
      const sku = `DRF-${prodCounter}`;
      if (existingSkus.has(sku)) continue;

      const name = edition === "Edition I" ? baseName : `${baseName} (${edition})`;
      const slug = slugify(name);
      const imgs = IMAGE_POOL[imgKey];
      const mainImg = imgs[i % imgs.length];
      const sizes = imgKey === "footwear" ? ["7", "8", "9", "10", "11"] : imgKey === "electronics" ? ["128GB", "256GB", "512GB"] : ["S", "M", "L", "XL"];
      const colors = ["Obsidian Black", "Ivory", "Slate Grey"];

      db.products.push({
        id: `prod-${prodCounter}`,
        sku,
        slug,
        barcode: `8901234${prodCounter}`,
        name,
        categoryId: catId,
        category: catName,
        brand,
        regularPrice: reg,
        salePrice: sale,
        discountPercent: Math.round(((reg - sale) / reg) * 100),
        taxRate: 8.5,
        currency: "USD",
        stockQty: 15 + (i % 35),
        reservedQty: 0,
        reorderLevel: 5,
        published: true,
        featured: i < 8,
        newArrival: edition === "Edition II",
        bestSeller: i % 3 === 0,
        rating: Number((4.2 + (i % 8) * 0.1).toFixed(1)),
        reviewCount: 12 + i * 3,
        image: mainImg,
        gallery: imgs,
        availableSizes: sizes,
        availableColors: colors,
        description: `${name} crafted by ${brand} with precision materials and modern ergonomics.`,
        createdAt: "2026-03-01T10:00:00.000Z",
      });
      existingSkus.add(sku);
    }
  }

  // 3. 5 Demo Customers
  const demoCustomers = [
    { id: "usr-demo-1", name: "Alex Morgan", email: "alex@example.test", phone: "+1 (555) 101-2020" },
    { id: "usr-demo-2", name: "Sophia Williams", email: "sophia@example.test", phone: "+1 (555) 202-3030" },
    { id: "usr-demo-3", name: "Ethan Carter", email: "ethan@example.test", phone: "+1 (555) 303-4040" },
    { id: "usr-demo-4", name: "Olivia Brown", email: "olivia@example.test", phone: "+1 (555) 404-5050" },
    { id: "usr-demo-5", name: "Noah Wilson", email: "noah@example.test", phone: "+1 (555) 505-6060" },
  ];
  const demoHash = hashPassword("Password123!");
  for (const c of demoCustomers) {
    if (!existingEmails.has(c.email)) {
      db.users.push({
        ...c,
        role: "customer",
        passwordHash: demoHash,
        status: "active",
        createdAt: "2026-03-05T10:00:00.000Z",
      });
      existingEmails.add(c.email);
    }
    if (!db.addresses[c.id]) {
      db.addresses[c.id] = [
        {
          id: `addr-${c.id}-1`,
          name: c.name,
          phone: c.phone,
          street: "450 Mercer Street, Apt 4B",
          city: "New York",
          state: "NY",
          postalCode: "10013",
          country: "United States",
          type: "delivery",
          isDefault: true,
        },
      ];
    }
    if (!db.wishlists[c.id]) {
      db.wishlists[c.id] = [db.products[0]?.id, db.products[4]?.id].filter(Boolean);
    }
  }

  // 4. 15+ Demo Orders, Payments, Shipments
  const existingOrderIds = new Set(db.orders.map((o) => o.id));
  const statuses = ["confirmed", "processing", "shipped", "delivered", "cancelled"];
  for (let i = 1; i <= 15; i++) {
    const orderId = `ORD-DEMO-${1000 + i}`;
    if (existingOrderIds.has(orderId)) continue;
    const cust = demoCustomers[(i - 1) % demoCustomers.length];
    const prod = db.products[(i * 2) % db.products.length];
    const status = statuses[(i - 1) % statuses.length];
    const total = Number((prod.salePrice * 1.085).toFixed(2));

    db.orders.push({
      id: orderId,
      reference: orderId,
      userId: cust.id,
      customerName: cust.name,
      customerEmail: cust.email,
      items: [{ productId: prod.id, name: prod.name, sku: prod.sku, quantity: 1, price: prod.salePrice }],
      subtotal: prod.salePrice,
      tax: Number((prod.salePrice * 0.085).toFixed(2)),
      shipping: 0,
      total,
      status,
      paymentStatus: status === "cancelled" ? "refunded" : "paid",
      deliveryStatus: status === "delivered" ? "delivered" : status === "shipped" ? "in_transit" : "pending",
      createdAt: `2026-03-${String(10 + i).padStart(2, "0")}T12:00:00.000Z`,
    });

    db.payments.push({
      id: `PAY-DEMO-${1000 + i}`,
      orderId,
      userId: cust.id,
      amount: total,
      currency: "USD",
      method: "card_sandbox",
      status: status === "cancelled" ? "refunded" : "succeeded",
      createdAt: `2026-03-${String(10 + i).padStart(2, "0")}T12:01:00.000Z`,
    });

    db.shipments.push({
      id: `SHP-DEMO-${1000 + i}`,
      orderId,
      userId: cust.id,
      carrier: "DRIFT Express",
      trackingNumber: `DRFTRK${90000 + i}`,
      status: status === "delivered" ? "delivered" : status === "shipped" ? "in_transit" : "preparing",
      createdAt: `2026-03-${String(10 + i).padStart(2, "0")}T14:00:00.000Z`,
    });
  }

  // 5. Demo Coupons
  const existingCoupons = new Set(db.coupons.map((c) => c.code));
  for (const cp of [
    { id: "cp-welcome10", code: "WELCOME10", discountType: "percent", discountValue: 10, minOrder: 50, active: true },
    { id: "cp-save15", code: "SAVE15", discountType: "percent", discountValue: 15, minOrder: 120, active: true },
    { id: "cp-freeship", code: "FREESHIP", discountType: "shipping", discountValue: 100, minOrder: 0, active: true },
  ]) {
    if (!existingCoupons.has(cp.code)) {
      db.coupons.push(cp);
    }
  }

  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf8");
  console.log("Seed complete:", {
    users: db.users.length,
    products: db.products.length,
    categories: db.categories.length,
    orders: db.orders.length,
    payments: db.payments.length,
    shipments: db.shipments.length,
    coupons: db.coupons.length,
  });
}

run();
