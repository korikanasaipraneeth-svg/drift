"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import CustomerAccountLayout from "@/components/account/CustomerAccountLayout";

export default function OrderDetailPage({ params }) {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [reordering, setReordering] = useState(false);
  const [reorderFeedback, setReorderFeedback] = useState(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/my/orders/${encodeURIComponent(params.orderId)}`, { cache: "no-store" });
    if (res.ok) setData(await res.json());
    else setError("Order not found or unauthorized.");
  }, [params.orderId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async () => {
    const res = await fetch(`/api/my/orders/${encodeURIComponent(params.orderId)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cancel" }),
    });
    if (res.ok) load();
  };

  const handleReorder = async (items = null) => {
    if (reordering) return;
    setReordering(true);
    setReorderFeedback(null);
    try {
      const res = await fetch(`/api/my/orders/${encodeURIComponent(params.orderId)}/reorder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(items ? { items } : {}),
      });
      const json = await res.json();
      if (!res.ok) {
        setReorderFeedback({ type: "error", text: json.message || "Could not reorder items." });
        return;
      }
      if (json.skipped?.length > 0) {
        setReorderFeedback({
          type: "warning",
          text: `${json.message}. ${json.skipped.length} item(s) unavailable or out of stock.`,
        });
      }
      router.push(json.redirectTo || "/cart");
    } catch {
      setReorderFeedback({ type: "error", text: "Network error while reordering." });
    } finally {
      setReordering(false);
    }
  };

  return (
    <CustomerAccountLayout title={`Order ${data?.order?.reference || ""}`}>
      {error ? (
        <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">{error}</div>
      ) : !data ? (
        <div className="rounded-3xl border border-black/10 bg-white p-6 text-sm text-ink/60">Loading order...</div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-black/10 bg-white p-6">
            <div>
              <p className="text-xs text-ink/50">Placed on {new Date(data.order.createdAt).toLocaleString()}</p>
              <p className="mt-1 text-sm font-medium capitalize">Status: {data.order.status} · Payment: {data.order.paymentStatus}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={reordering}
                onClick={() => handleReorder(null)}
                className="rounded-full bg-ink px-4 py-2 text-xs font-medium text-white hover:bg-ink/90 disabled:opacity-50"
              >
                {reordering ? "Adding to Cart..." : "Buy Again"}
              </button>
              {["pending", "confirmed", "preparing"].includes((data.order.status || "").toLowerCase()) && (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="rounded-full border border-red-300 px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  Cancel Order
                </button>
              )}
              <Link href="/my/returns" className="rounded-full border border-black/15 px-4 py-2 text-xs font-medium">
                Request Return
              </Link>
            </div>
          </div>

          {reorderFeedback && (
            <div
              className={`rounded-2xl border p-4 text-xs ${
                reorderFeedback.type === "error"
                  ? "border-red-200 bg-red-50 text-red-700"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              {reorderFeedback.text}
            </div>
          )}

          <div className="rounded-3xl border border-black/10 bg-white p-6">
            <h2 className="mb-4 font-serif text-xl font-semibold">Order & Delivery Timeline</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {[
                { key: "placed", label: "Order Placed", done: true },
                { key: "payment", label: "Payment Confirmed", done: data.order.paymentStatus === "paid" || data.order.status !== "pending" },
                { key: "processing", label: "Processing", done: ["confirmed", "preparing", "packed", "shipped", "delivered"].includes((data.order.status || "").toLowerCase()) },
                { key: "shipped", label: "Shipped", done: ["shipped", "delivered"].includes((data.order.status || "").toLowerCase()) },
                { key: "delivered", label: "Delivered", done: (data.order.status || "").toLowerCase() === "delivered" },
              ].map((st) => (
                <div
                  key={st.key}
                  className={`rounded-2xl border p-3 text-xs ${
                    st.done ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-black/10 bg-black/[0.02] text-ink/50"
                  }`}
                >
                  <p className="font-semibold">{st.label}</p>
                  <p className="mt-1">{st.done ? "Completed" : "Pending"}</p>
                </div>
              ))}
            </div>
            {data.shipments?.length > 0 && (
              <div className="mt-4 text-xs text-ink/70">
                Carrier: <span className="font-medium">{data.shipments[0].carrier || "Standard"}</span> · Tracking:{" "}
                <span className="font-mono font-medium">{data.shipments[0].trackingNumber || "Pending"}</span>
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-black/10 bg-white p-6">
            <h2 className="mb-4 font-serif text-xl font-semibold">Items</h2>
            <div className="divide-y divide-black/5 text-sm">
              {(data.order.items || []).map((item, idx) => (
                <div key={idx} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-xs text-ink/50">Qty: {item.quantity}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="font-semibold">${Number(item.lineTotal || item.unitPrice * item.quantity).toFixed(2)}</p>
                    <button
                      type="button"
                      disabled={reordering}
                      onClick={() => handleReorder([item])}
                      className="rounded-full border border-black/15 px-3 py-1 text-xs font-medium hover:bg-black/5 disabled:opacity-50"
                    >
                      Buy Again
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 border-t border-black/10 pt-4 text-sm space-y-1">
              <div className="flex justify-between text-ink/60"><span>Subtotal</span><span>${Number(data.order.subtotal || 0).toFixed(2)}</span></div>
              <div className="flex justify-between text-ink/60"><span>Tax</span><span>${Number(data.order.tax || 0).toFixed(2)}</span></div>
              <div className="flex justify-between text-ink/60"><span>Shipping</span><span>${Number(data.order.shipping || 0).toFixed(2)}</span></div>
              <div className="flex justify-between font-semibold text-base pt-2"><span>Total</span><span>${Number(data.order.total).toFixed(2)}</span></div>
            </div>
          </div>
        </div>
      )}
    </CustomerAccountLayout>
  );
}
