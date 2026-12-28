import { validateAddressFields } from "@backend/services/portal.service";

export function ensureCheckoutCollections(db) {
  if (!Array.isArray(db.pickupLocations) || db.pickupLocations.length === 0) {
    db.pickupLocations = [
      {
        id: "pickup-atelier-nyc",
        code: "NYC-SOHO",
        name: "DRIFT Flagship Atelier — SoHo",
        address: "142 Mercer Street, New York, NY 10012",
        country: "US",
        phone: "+1-212-555-0142",
        openingHours: "Mon–Sat 10:00–20:00, Sun 11:00–18:00",
        instructions: "Present your order reference and photo ID at the Concierge Desk.",
        isActive: true,
      },
      {
        id: "pickup-atelier-mumbai",
        code: "BOM-KALA",
        name: "DRIFT Atelier — Kala Ghoda",
        address: "18 Rope Walk Lane, Fort, Mumbai, MH 400001",
        country: "IN",
        phone: "+91-22-5550-0198",
        openingHours: "Mon–Sun 11:00–20:30",
        instructions: "Collect from the Private Client Lounge on Level 1.",
        isActive: true,
      },
    ];
  }
  if (!Array.isArray(db.customCheckoutFields)) {
    db.customCheckoutFields = [
      {
        id: "cf-gift-message",
        key: "giftMessage",
        label: "Gift Message (Optional)",
        type: "textarea",
        required: false,
        enabled: true,
        order: 1,
      },
      {
        id: "cf-delivery-instructions",
        key: "deliveryInstructions",
        label: "Delivery Instructions",
        type: "text",
        required: false,
        enabled: true,
        order: 2,
      },
    ];
  }
  return db;
}

export function getAvailableDeliveryDates(db, { deliveryMethod = "standard" } = {}) {
  const leadDays = deliveryMethod === "express" ? 1 : deliveryMethod === "pickup" ? 1 : 3;
  const maxDailyCapacity = 50;
  const orders = Array.isArray(db.orders) ? db.orders : [];
  const dates = [];
  const today = new Date();

  for (let offset = leadDays; offset <= leadDays + 10; offset++) {
    const d = new Date(today);
    d.setDate(today.getDate() + offset);
    // Skip Sundays for standard/express carrier dispatch
    if (d.getDay() === 0 && deliveryMethod !== "pickup") continue;
    const isoDate = d.toISOString().slice(0, 10);
    const bookedCount = orders.filter((o) => o.preferredDeliveryDate === isoDate).length;
    dates.push({
      date: isoDate,
      label: d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }),
      available: bookedCount < maxDailyCapacity,
      remainingCapacity: Math.max(0, maxDailyCapacity - bookedCount),
    });
  }
  return dates;
}

export function validateCheckoutAddress(address, deliveryMethod) {
  if (deliveryMethod === "pickup") return [];
  return validateAddressFields(address || {});
}

export function validateCustomFields(db, submitted = {}) {
  ensureCheckoutCollections(db);
  const errors = [];
  const sanitized = {};
  for (const field of db.customCheckoutFields) {
    if (!field.enabled) continue;
    const val = submitted[field.key];
    if (field.required && (val === undefined || val === null || String(val).trim() === "")) {
      errors.push(`${field.label} is required`);
    } else if (val !== undefined && val !== null && String(val).trim() !== "") {
      sanitized[field.key] = String(val).trim().slice(0, 500);
    }
  }
  return { errors, sanitized };
}

export function checkInvoiceEligibility(db, user, orderTotal = 0) {
  if (!user) return { eligible: false, reason: "Authentication required for Pay on Invoice" };
  const record = (db.users || []).find((u) => u.id === user.id);
  const eligible = Boolean(record?.invoiceEligible || record?.tier === "vip");
  if (!eligible) {
    return { eligible: false, reason: "Account is not approved for Pay on Invoice terms" };
  }
  const creditLimit = Number(record?.creditLimit ?? 10000);
  const outstanding = (db.invoices || [])
    .filter((i) => i.customerId === user.id && i.status !== "paid")
    .reduce((sum, i) => sum + Number(i.outstanding ?? i.total ?? 0), 0);

  if (outstanding + orderTotal > creditLimit) {
    return { eligible: false, reason: "Order exceeds available invoice credit limit" };
  }
  return {
    eligible: true,
    paymentTermsDays: Number(record?.paymentTermsDays ?? 30),
    availableCredit: Number((creditLimit - outstanding).toFixed(2)),
  };
}

export function calculateOrderTax(db, { taxableAmount, shippingCost = 0, country = "US", state = "" }) {
  const normalizedCountry = String(country || "US").toUpperCase();
  const base = Number(taxableAmount || 0) + Number(shippingCost || 0);

  if (normalizedCountry === "IN") {
    const gstRate = 18;
    const totalTax = Number(((base * gstRate) / 100).toFixed(2));
    const isIntraState = String(state || "").trim().toUpperCase() === "MH";
    return {
      rate: gstRate,
      totalTax,
      breakdown: isIntraState
        ? {
            cgst: Number((totalTax / 2).toFixed(2)),
            sgst: Number((totalTax / 2).toFixed(2)),
            igst: 0,
            regime: "IN_GST_INTRA",
          }
        : {
            cgst: 0,
            sgst: 0,
            igst: totalTax,
            regime: "IN_GST_INTER",
          },
    };
  }

  const rate = Number(db.settings?.taxRate ?? 8.5);
  const totalTax = Number(((base * rate) / 100).toFixed(2));
  return {
    rate,
    totalTax,
    breakdown: {
      taxName: "Sales Tax",
      rate,
      regime: `${normalizedCountry}_STANDARD`,
    },
  };
}

export function calculateShippingCost(db, { deliveryMethod = "standard", subtotal = 0, totalWeightKg = 1 }) {
  if (deliveryMethod === "pickup") {
    return { shippingCost: 0, carrier: "Store Pickup", estimatedDays: "1-2 business days" };
  }
  const freeThreshold = Number(db.settings?.freeShippingThreshold ?? 150);
  if (deliveryMethod === "express") {
    const weightSurcharge = Math.max(0, Math.ceil(totalWeightKg - 2)) * 4;
    return {
      shippingCost: Number((18 + weightSurcharge).toFixed(2)),
      carrier: "DRIFT Express Air",
      estimatedDays: "1-2 business days",
    };
  }
  if (subtotal >= freeThreshold) {
    return { shippingCost: 0, carrier: "DRIFT Standard", estimatedDays: "3-5 business days" };
  }
  const weightSurcharge = Math.max(0, Math.ceil(totalWeightKg - 2)) * 2;
  return {
    shippingCost: Number((10 + weightSurcharge).toFixed(2)),
    carrier: "DRIFT Standard",
    estimatedDays: "3-5 business days",
  };
}

export function validateOrderQuantities(items, products) {
  const errors = [];
  for (const item of items) {
    const product = products.find((p) => p.id === item.productId);
    if (!product) continue;
    const qty = Number(item.quantity || 1);
    const minQty = Number(product.minOrderQty || 1);
    const maxQty = Number(product.maxOrderQty || 99);
    if (qty < minQty) {
      errors.push(`${product.name} requires a minimum order quantity of ${minQty}`);
    }
    if (qty > maxQty) {
      errors.push(`${product.name} allows a maximum quantity of ${maxQty}`);
    }
  }
  return errors;
}

export function buildOrderTimeline(order, shipment = null) {
  const status = String(order?.status || "pending").toLowerCase();
  const shipStatus = String(shipment?.status || "").toLowerCase();

  const stages = [
    { key: "placed", label: "Order Placed", completed: true },
    { key: "payment", label: "Payment Confirmed", completed: order?.paymentStatus === "paid" || status !== "pending" },
    { key: "processing", label: "Processing", completed: ["confirmed", "preparing", "packed", "shipped", "delivered"].includes(status) },
    { key: "shipped", label: "Shipped", completed: ["shipped", "delivered"].includes(status) || ["in_transit", "out_for_delivery", "delivered"].includes(shipStatus) },
    { key: "delivered", label: "Delivered", completed: status === "delivered" || shipStatus === "delivered" },
  ];

  return {
    orderReference: order?.reference || order?.id,
    status,
    paymentStatus: order?.paymentStatus || "pending",
    deliveryMethod: order?.deliveryMethod || "standard",
    preferredDeliveryDate: order?.preferredDeliveryDate || null,
    pickupLocation: order?.pickupLocation || null,
    carrier: shipment?.carrier || null,
    trackingNumber: shipment?.trackingNumber || null,
    stages,
  };
}
