"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import CustomerAccountLayout from "@/components/account/CustomerAccountLayout";

export default function OrderDetailPage({ params }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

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
            <div className="flex gap-2">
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

          <div className="rounded-3xl border border-black/10 bg-white p-6">
            <h2 className="mb-4 font-serif text-xl font-semibold">Items</h2>
            <div className="divide-y divide-black/5 text-sm">
              {(data.order.items || []).map((item, idx) => (
                <div key={idx} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-xs text-ink/50">Qty: {item.quantity}</p>
                  </div>
                  <p className="font-semibold">${Number(item.lineTotal || item.unitPrice * item.quantity).toFixed(2)}</p>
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
