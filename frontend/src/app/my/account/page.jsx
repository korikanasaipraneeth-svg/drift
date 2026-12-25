"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import CustomerAccountLayout from "@/components/account/CustomerAccountLayout";

export default function MyAccountOverviewPage() {
  const [data, setData] = useState(null);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/my/overview", { cache: "no-store" });
      if (res.ok) setData(await res.json());
    })();
  }, []);

  return (
    <CustomerAccountLayout title="Account Overview">
      {!data ? (
        <div className="rounded-3xl border border-black/10 bg-white p-8 text-sm text-ink/60">Loading overview...</div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: "Total Orders", value: data.stats.totalOrders, href: "/my/orders" },
              { label: "Active Deliveries", value: data.stats.activeDeliveries, href: "/my/deliveries" },
              { label: "Saved Addresses", value: data.stats.savedAddresses, href: "/my/addresses" },
              { label: "Wishlist Items", value: data.stats.wishlistCount, href: "/wishlist" },
            ].map((s) => (
              <Link
                key={s.label}
                href={s.href}
                className="rounded-3xl border border-black/10 bg-white p-5 transition-shadow hover:shadow-neu"
              >
                <p className="text-xs text-ink/50">{s.label}</p>
                <p className="mt-2 font-serif text-3xl font-semibold text-ink">{s.value}</p>
              </Link>
            ))}
          </div>

          <div className="rounded-3xl border border-black/10 bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold">Recent Orders</h2>
              <Link href="/my/orders" className="text-xs font-medium underline">View all</Link>
            </div>
            {data.recentOrders.length === 0 ? (
              <p className="text-sm text-ink/60">No orders placed yet.</p>
            ) : (
              <div className="divide-y divide-black/5 text-sm">
                {data.recentOrders.map((o) => (
                  <Link
                    key={o.id}
                    href={`/my/orders/${o.id}`}
                    className="flex items-center justify-between py-3 hover:bg-black/[0.02]"
                  >
                    <div>
                      <p className="font-medium text-ink">{o.reference || o.id}</p>
                      <p className="text-xs text-ink/50">{new Date(o.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">${Number(o.total).toFixed(2)}</p>
                      <p className="text-xs capitalize text-ink/60">{o.status}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </CustomerAccountLayout>
  );
}
