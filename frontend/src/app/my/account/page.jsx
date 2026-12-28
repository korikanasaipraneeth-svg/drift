"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import CustomerAccountLayout from "@/components/account/CustomerAccountLayout";

function formatMoney(amount, currency = "USD") {
  try {
    return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency,
    }).format(Number(amount || 0));
  } catch {
    return `$${Number(amount || 0).toFixed(2)}`;
  }
}

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function MyAccountOverviewPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const fetchedRef = useRef(false);

  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    (async () => {
      try {
        const res = await fetch("/api/my/overview", { cache: "no-store" });
        if (!res.ok) {
          throw new Error("Unable to load account overview");
        }
        setData(await res.json());
      } catch (err) {
        setError(err.message || "Failed to load overview");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const currency = data?.storeConfig?.currency || "USD";

  return (
    <CustomerAccountLayout title="Account Overview">
      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-3xl border border-black/10 bg-white/70 p-5" />
            ))}
          </div>
          <div className="h-48 animate-pulse rounded-3xl border border-black/10 bg-white/70 p-6" />
        </div>
      ) : error ? (
        <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            {[
              { label: "Total Orders", value: data.stats.totalOrders, href: "/my/orders" },
              { label: "Pending Payments", value: data.stats.pendingPayments, href: "/my/payments" },
              { label: "Completed Payments", value: data.stats.completedPayments, href: "/my/payments" },
              { label: "Active Deliveries", value: data.stats.activeDeliveries, href: "/my/deliveries" },
              { label: "Delivered Orders", value: data.stats.deliveredOrders, href: "/my/deliveries" },
              { label: "Saved Addresses", value: data.stats.savedAddresses, href: "/my/addresses" },
              { label: "Wishlist Items", value: data.stats.wishlistCount, href: "/wishlist" },
              { label: "Open Tickets", value: data.stats.openTickets, href: "/my/support" },
              { label: "Open Returns", value: data.stats.openReturns, href: "/my/returns" },
              { label: "Loyalty Balance", value: data.stats.loyaltyBalance, href: "/my/ewallet" },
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

          <div className="grid gap-6 lg:grid-cols-2">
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
                        <p className="text-xs text-ink/50">{formatDate(o.createdAt)}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">{formatMoney(o.total, o.currency || currency)}</p>
                        <p className="text-xs capitalize text-ink/60">{o.status}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-black/10 bg-white p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold">Recent Invoices</h2>
                <Link href="/my/invoices" className="text-xs font-medium underline">View all</Link>
              </div>
              {data.recentInvoices.length === 0 ? (
                <p className="text-sm text-ink/60">No invoices issued yet.</p>
              ) : (
                <div className="divide-y divide-black/5 text-sm">
                  {data.recentInvoices.map((inv) => (
                    <Link
                      key={inv.id}
                      href="/my/invoices"
                      className="flex items-center justify-between py-3 hover:bg-black/[0.02]"
                    >
                      <div>
                        <p className="font-medium text-ink">{inv.number || inv.id}</p>
                        <p className="text-xs text-ink/50">{formatDate(inv.issuedAt || inv.createdAt)}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">{formatMoney(inv.total, inv.currency || currency)}</p>
                        <p className="text-xs capitalize text-ink/60">{inv.status}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-black/10 bg-white p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold">Recent Deliveries</h2>
                <Link href="/my/deliveries" className="text-xs font-medium underline">View all</Link>
              </div>
              {data.recentDeliveries.length === 0 ? (
                <p className="text-sm text-ink/60">No deliveries recorded yet.</p>
              ) : (
                <div className="divide-y divide-black/5 text-sm">
                  {data.recentDeliveries.map((d) => (
                    <div key={d.id} className="flex items-center justify-between py-3">
                      <div>
                        <p className="font-medium text-ink">{d.trackingNumber || d.id}</p>
                        <p className="text-xs text-ink/50">{d.carrier || "Standard Courier"}</p>
                      </div>
                      <span className="rounded-full bg-black/5 px-3 py-1 text-xs capitalize text-ink/70">
                        {d.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-black/10 bg-white p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold">Account Activity</h2>
                <Link href="/my/security" className="text-xs font-medium underline">Security</Link>
              </div>
              {data.accountActivity.length === 0 ? (
                <p className="text-sm text-ink/60">No recent security or account activity.</p>
              ) : (
                <div className="divide-y divide-black/5 text-sm">
                  {data.accountActivity.map((act) => (
                    <div key={act.id} className="flex items-center justify-between py-3">
                      <div>
                        <p className="font-medium text-ink">{act.action}</p>
                        <p className="text-xs text-ink/50">{formatDate(act.createdAt)}</p>
                      </div>
                      <span className="text-xs text-ink/50">{act.ipAddress || "—"}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </CustomerAccountLayout>
  );
}
