export function ensureReturnCollections(db) {
  if (!Array.isArray(db.returnReasons) || db.returnReasons.length === 0) {
    db.returnReasons = [
      { id: "rr-size", code: "wrong_size", label: "Wrong size / fit", requiresComment: false, enabled: true, order: 1 },
      { id: "rr-color", code: "wrong_color", label: "Wrong color", requiresComment: false, enabled: true, order: 2 },
      { id: "rr-damaged", code: "damaged", label: "Damaged in transit", requiresComment: true, enabled: true, order: 3 },
      { id: "rr-defective", code: "defective", label: "Defective product", requiresComment: true, enabled: true, order: 4 },
      { id: "rr-incorrect", code: "incorrect_item", label: "Incorrect item received", requiresComment: false, enabled: true, order: 5 },
      { id: "rr-desc", code: "not_as_described", label: "Not as described", requiresComment: true, enabled: true, order: 6 },
      { id: "rr-mind", code: "changed_mind", label: "Changed mind", requiresComment: false, enabled: true, order: 7 },
    ];
  }
  if (!Array.isArray(db.returns)) db.returns = [];
  if (!Array.isArray(db.refunds)) db.refunds = [];
  if (!Array.isArray(db.returnShipments)) db.returnShipments = [];
  if (!Array.isArray(db.reconciliationLogs)) db.reconciliationLogs = [];
  return db;
}

export function getReturnableQuantities(db, order) {
  ensureReturnCollections(db);
  const existingReturns = (db.returns || []).filter(
    (r) => r.orderId === order.id && !["cancelled", "rejected"].includes((r.status || "").toLowerCase())
  );

  const usedByProduct = new Map();
  for (const ret of existingReturns) {
    for (const item of ret.items || []) {
      const key = `${item.productId}:${JSON.stringify(item.variant || {})}`;
      usedByProduct.set(key, (usedByProduct.get(key) || 0) + Number(item.quantity || 0));
    }
  }

  return (order.items || []).map((item) => {
    const key = `${item.productId}:${JSON.stringify(item.variant || {})}`;
    const alreadyReturned = usedByProduct.get(key) || 0;
    const purchasedQty = Number(item.quantity || 0);
    const returnableQty = Math.max(0, purchasedQty - alreadyReturned);
    return {
      productId: item.productId,
      name: item.name,
      variant: item.variant || {},
      unitPrice: Number(item.unitPrice || 0),
      purchasedQty,
      alreadyReturned,
      returnableQty,
    };
  });
}

export function validateReturnEligibility(db, order, requestedItems, reasonCode, comments = "") {
  ensureReturnCollections(db);
  const status = String(order.status || "").toLowerCase();
  if (status === "cancelled") {
    return { eligible: false, error: "Cancelled orders cannot be returned" };
  }
  if (order.paymentStatus !== "paid" && order.paymentMethod !== "invoice") {
    return { eligible: false, error: "Unpaid orders are not eligible for return" };
  }

  const windowDays = Number(db.settings?.returnWindowDays ?? 30);
  const ageDays = (Date.now() - new Date(order.createdAt).getTime()) / 86400000;
  if (ageDays > windowDays) {
    return { eligible: false, error: `Return window (${windowDays} days) has expired for this order` };
  }

  const reasonObj = (db.returnReasons || []).find(
    (r) => (r.code === reasonCode || r.label === reasonCode) && r.enabled !== false
  );
  if (!reasonObj) {
    return { eligible: false, error: "Invalid or disabled return reason" };
  }
  if (reasonObj.requiresComment && !String(comments || "").trim()) {
    return { eligible: false, error: `Comments are required for "${reasonObj.label}"` };
  }

  const returnable = getReturnableQuantities(db, order);
  const validatedItems = [];

  for (const reqItem of requestedItems || []) {
    const qty = Math.max(1, parseInt(reqItem.quantity || 0, 10) || 0);
    const match = returnable.find((r) => r.productId === reqItem.productId);
    if (!match) {
      return { eligible: false, error: `Item ${reqItem.productId} does not belong to this order` };
    }
    if (qty > match.returnableQty) {
      return {
        eligible: false,
        error: `Requested return quantity (${qty}) exceeds returnable quantity (${match.returnableQty}) for ${match.name}`,
      };
    }
    validatedItems.push({
      productId: match.productId,
      name: match.name,
      variant: match.variant,
      quantity: qty,
      unitPrice: match.unitPrice,
      lineRefundAmount: Number((match.unitPrice * qty).toFixed(2)),
    });
  }

  if (validatedItems.length === 0) {
    return { eligible: false, error: "At least one valid item must be selected for return" };
  }

  return { eligible: true, reasonSnapshot: reasonObj.label, validatedItems };
}

export function calculateEligibleRefund(db, order, returnRequest) {
  const alreadyRefunded = (db.refunds || [])
    .filter((rf) => rf.orderId === order.id && rf.status === "completed")
    .reduce((sum, rf) => sum + Number(rf.amount || 0), 0);

  const requestedRefund = (returnRequest.items || []).reduce(
    (sum, item) => sum + Number(item.unitPrice || 0) * Number(item.quantity || 0),
    0
  );

  const maxRemaining = Math.max(0, Number(order.total || 0) - alreadyRefunded);
  return Number(Math.min(requestedRefund, maxRemaining).toFixed(2));
}

export function createReturnShipmentLabel(db, returnRequest) {
  ensureReturnCollections(db);
  if (returnRequest.status !== "approved") {
    throw new Error("Return shipping labels can only be generated for approved returns");
  }
  const existing = (db.returnShipments || []).find((s) => s.returnId === returnRequest.id);
  if (existing) return existing;

  const shipment = {
    id: `rship-${Date.now()}`,
    returnId: returnRequest.id,
    returnReference: returnRequest.reference,
    orderId: returnRequest.orderId,
    customerId: returnRequest.customerId,
    carrier: "DRIFT Reverse Logistics",
    trackingNumber: `RMA-${Date.now().toString().slice(-8)}`,
    status: "label_created",
    expiresAt: new Date(Date.now() + 14 * 86400000).toISOString(),
    createdAt: new Date().toISOString(),
  };
  db.returnShipments.unshift(shipment);
  return shipment;
}

export function reconcileWebhookEvent(db, { provider, eventId, payload }) {
  ensureReturnCollections(db);
  const eventType = payload?.event || payload?.type || "unknown";
  const txId =
    payload?.payload?.payment?.entity?.id ||
    payload?.data?.object?.id ||
    null;

  let matchedPayment = null;
  if (txId) {
    matchedPayment = (db.payments || []).find(
      (p) => p.transactionId === txId || p.reference === txId
    );
  }

  if (matchedPayment) {
    if (eventType === "payment.captured" || eventType === "payment_intent.succeeded") {
      matchedPayment.status = "paid";
      const order = (db.orders || []).find((o) => o.id === matchedPayment.orderId);
      if (order) order.paymentStatus = "paid";
    } else if (eventType === "payment.failed" || eventType === "payment_intent.payment_failed") {
      matchedPayment.status = "failed";
    } else if (eventType === "refund.processed" || eventType === "charge.refunded") {
      matchedPayment.status = "refunded";
    }
  }

  const log = {
    id: `rec-${Date.now()}`,
    provider,
    eventId,
    eventType,
    transactionId: txId,
    matchedPaymentId: matchedPayment?.id || null,
    status: matchedPayment ? "reconciled" : "unmatched_logged",
    processedAt: new Date().toISOString(),
  };
  db.reconciliationLogs.unshift(log);
  if (db.reconciliationLogs.length > 500) db.reconciliationLogs.length = 500;
  return log;
}
