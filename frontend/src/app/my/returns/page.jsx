"use client";

import { useEffect, useState, useCallback } from "react";
import CustomerAccountLayout from "@/components/account/CustomerAccountLayout";

export default function MyReturnsPage() {
  const [returns, setReturns] = useState([]);
  const [orders, setOrders] = useState([]);
  const [orderId, setOrderId] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const [rRes, oRes] = await Promise.all([
      fetch("/api/my/returns", { cache: "no-store" }),
      fetch("/api/my/orders", { cache: "no-store" }),
    ]);
    if (rRes.ok) setReturns((await rRes.json()).returns || []);
    if (oRes.ok) {
      const oData = await oRes.json();
      setOrders(oData.orders || []);
      setOrderId((prev) => prev || oData.orders?.[0]?.id || "");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/my/returns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, reason }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not submit return");
      return;
    }
    setReason("");
    load();
  };

  return (
    <CustomerAccountLayout title="My Returns">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          {returns.length === 0 ? (
            <div className="rounded-3xl border border-black/10 bg-white p-6 text-sm text-ink/60">No return requests.</div>
          ) : (
            returns.map((r) => (
              <div key={r.id} className="rounded-3xl border border-black/10 bg-white p-5">
                <div className="flex justify-between">
                  <p className="font-semibold text-ink">{r.reference}</p>
                  <span className="rounded-full bg-black/5 px-2.5 py-0.5 text-xs capitalize">{r.status}</span>
                </div>
                <p className="mt-1 text-xs text-ink/50">Order: {r.orderReference}</p>
                <p className="mt-2 text-sm text-ink/70">{r.reason}</p>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSubmit} className="h-fit space-y-4 rounded-3xl border border-black/10 bg-white p-6">
          <h2 className="font-serif text-xl font-semibold">Request a Return</h2>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <select
            required
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            className="w-full rounded-xl border border-black/15 px-4 py-2.5 text-sm"
          >
            <option value="">Select Order</option>
            {orders.map((o) => (
              <option key={o.id} value={o.id}>{o.reference || o.id} (${Number(o.total).toFixed(2)})</option>
            ))}
          </select>
          <textarea
            required
            rows={3}
            placeholder="Reason for return..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-xl border border-black/15 px-4 py-2.5 text-sm"
          />
          <button type="submit" className="w-full rounded-full bg-ink py-3 text-xs font-medium text-white">
            Submit Return Request
          </button>
        </form>
      </div>
    </CustomerAccountLayout>
  );
}
