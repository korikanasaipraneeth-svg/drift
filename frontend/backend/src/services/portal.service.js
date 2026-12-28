import crypto from "crypto";

export function hashToken(rawToken) {
  return crypto.createHash("sha256").update(String(rawToken)).digest("hex");
}

export function generateSecureToken(bytes = 32) {
  const raw = crypto.randomBytes(bytes).toString("base64url");
  return { raw, hash: hashToken(raw) };
}

export function resolveStore(db, requestedStoreCode) {
  const stores = Array.isArray(db.stores) && db.stores.length > 0
    ? db.stores
    : [
        {
          id: "store-default",
          code: "default",
          name: db.settings?.storeName || "DRIFT Atelier",
          currency: db.settings?.currency || "USD",
          taxRate: Number(db.settings?.taxRate ?? 8.5),
          guestCheckoutPolicy: db.settings?.guestCheckoutPolicy || "optional",
          registrationPolicy: db.settings?.registrationPolicy || "open",
          sharedCustomerAuth: true,
          isActive: true,
        },
      ];

  const code = requestedStoreCode || "default";
  return stores.find((s) => s.code === code && s.isActive !== false) || stores[0];
}

export function validateAddressFields(body) {
  const errors = [];
  const country = String(body.country || "US").toUpperCase();
  const postalCode = String(body.postalCode || "").trim();
  const phone = String(body.phone || "").trim();

  if (!body.line1 || String(body.line1).trim().length < 3) {
    errors.push("Address line 1 is required");
  }
  if (!body.city || String(body.city).trim().length < 2) {
    errors.push("City is required");
  }
  if (!postalCode) {
    errors.push("Postal code is required");
  } else if (country === "IN" && !/^[1-9][0-9]{5}$/.test(postalCode)) {
    errors.push("Indian PIN code must be 6 digits (cannot start with 0)");
  } else if (country === "US" && !/^\d{5}(-\d{4})?$/.test(postalCode)) {
    errors.push("US ZIP code must be 5 digits or ZIP+4");
  }

  if (phone) {
    const digits = phone.replace(/[\s\-()+]/g, "");
    if (country === "IN" && !/^(91)?[6-9]\d{9}$/.test(digits)) {
      errors.push("Indian phone number must be a valid 10-digit mobile number");
    } else if (digits.length < 7 || digits.length > 15) {
      errors.push("Phone number must be between 7 and 15 digits");
    }
  }

  return errors;
}

export function recordSecurityEvent(db, { userId = null, email = null, action, ipAddress = null, userAgent = null, metadata = {} }) {
  if (!Array.isArray(db.securityAuditLogs)) {
    db.securityAuditLogs = [];
  }
  const entry = {
    id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId,
    email,
    action,
    ipAddress,
    userAgent,
    metadata,
    createdAt: new Date().toISOString(),
  };
  db.securityAuditLogs.unshift(entry);
  if (db.securityAuditLogs.length > 500) {
    db.securityAuditLogs.length = 500;
  }
  return entry;
}

export function ensurePortalCollections(db) {
  if (!Array.isArray(db.stores) || db.stores.length === 0) {
    db.stores = [
      {
        id: "store-default",
        code: "default",
        name: db.settings?.storeName || "DRIFT Atelier",
        currency: db.settings?.currency || "USD",
        taxRate: Number(db.settings?.taxRate ?? 8.5),
        guestCheckoutPolicy: db.settings?.guestCheckoutPolicy || "optional",
        registrationPolicy: db.settings?.registrationPolicy || "open",
        sharedCustomerAuth: true,
        isActive: true,
      },
      {
        id: "store-in",
        code: "drift-in",
        name: "DRIFT India",
        currency: "INR",
        taxRate: 18,
        guestCheckoutPolicy: "optional_with_signup",
        registrationPolicy: "open",
        sharedCustomerAuth: true,
        isActive: true,
      },
    ];
  }
  if (!Array.isArray(db.customerGroups)) {
    db.customerGroups = [
      { id: "grp-standard", code: "standard", name: "Standard", discountPct: 0 },
      { id: "grp-vip", code: "vip", name: "VIP Atelier", discountPct: 10 },
    ];
  }
  if (!Array.isArray(db.pricelists)) {
    db.pricelists = [];
  }
  if (!Array.isArray(db.invitations)) {
    db.invitations = [];
  }
  if (!Array.isArray(db.quotations)) {
    db.quotations = [];
  }
  if (!Array.isArray(db.sessions)) {
    db.sessions = [];
  }
  if (!Array.isArray(db.securityAuditLogs)) {
    db.securityAuditLogs = [];
  }
  return db;
}
