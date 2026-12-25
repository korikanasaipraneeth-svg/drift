"use client";

import { useEffect, useState } from "react";
import CustomerAccountLayout from "@/components/account/CustomerAccountLayout";

export default function MyDeliveriesPage() {
  const [deliveries, setDeliveries] = useState([]);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/my/deliveries", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setDeliveries(data.deliveries || []);
      }
    })();
  }, []);

  return (
    <CustomerAccountLayout title="My Delivery Orders">
      <div className="space-y-4">
        {deliveries.length === 0 ? (
          <div className="rounded-3xl border border-black/10 bg-white p-8 text-sm text-ink/60">
            No active or past deliveries found.
          </div>
        ) : (
          deliveries.map((d) => (
            <div key={d.id} className="rounded-3xl border border-black/10 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-ink">{d.reference || d.id}</p>
                  <p className="text-xs text-ink/50">Order: {d.orderReference || d.orderId} · Carrier: {d.carrier}</p>
                </div>
                <span className="rounded-full bg-black/5 px-3 py-1 text-xs font-medium capitalize">{d.status}</span>
              </div>
              <p className="mt-3 text-xs text-ink/70">
                Tracking: <span className="font-mono font-medium">{d.trackingNumber}</span>
                {d.expectedDelivery && ` · Expected: ${new Date(d.expectedDelivery).toLocaleDateString()}`}
              </p>
            </div>
          ))
        )}
      </div>
    </CustomerAccountLayout>
  );
}
