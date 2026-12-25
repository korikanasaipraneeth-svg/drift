"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import CustomerAccountLayout from "@/components/account/CustomerAccountLayout";

export default function MyOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");

  useEffect(() => {
    (async () => {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (status !== "all") params.set("status", status);
      const res = await fetch(`/api/my/orders?${params.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
      }
    })();
  }, [q, status]);

  return (
    <CustomerAccountLayout title="My Orders">
      <div className="mb-4 flex flex-wrap gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search order reference..."
          className="rounded-full border border-black/15 bg-white px-4 py-2 text-xs"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-full border border-black/15 bg-white px-4 py-2 text-xs"
        >
          <option value="all">All Statuses</option>
          <option value="confirmed">Confirmed</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-3xl border border-black/10 bg-white p-6">
        {orders.length === 0 ? (
          <p className="text-sm text-ink/60">No orders found.</p>
        ) : (
          <table className="w-full min-w-[540px] text-left text-sm">
            <thead>
              <tr className="border-b border-black/10 text-xs uppercase text-ink/50">
                <th className="py-3">Reference</th>
                <th className="py-3">Date</th>
                <th className="py-3">Status</th>
                <th className="py-3">Total</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="py-3 font-medium">{o.reference || o.id}</td>
                  <td className="py-3 text-ink/60">{new Date(o.createdAt).toLocaleDateString()}</td>
                  <td className="py-3 capitalize">{o.status}</td>
                  <td className="py-3 font-semibold">${Number(o.total).toFixed(2)}</td>
                  <td className="py-3 text-right">
                    <Link href={`/my/orders/${o.id}`} className="text-xs font-medium underline">
                      View Details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </CustomerAccountLayout>
  );
}
