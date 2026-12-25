"use client";

import { useEffect, useState } from "react";
import CustomerAccountLayout from "@/components/account/CustomerAccountLayout";

export default function MyInvoicesPage() {
  const [invoices, setInvoices] = useState([]);

  const load = async () => {
    const res = await fetch("/api/my/invoices", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setInvoices(data.invoices || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const payInvoice = async (id) => {
    const res = await fetch(`/api/my/invoices/${id}`, { method: "POST" });
    if (res.ok) load();
  };

  return (
    <CustomerAccountLayout title="My Invoices">
      <div className="overflow-x-auto rounded-3xl border border-black/10 bg-white p-6">
        {invoices.length === 0 ? (
          <p className="text-sm text-ink/60">No invoices available.</p>
        ) : (
          <table className="w-full min-w-[540px] text-left text-sm">
            <thead>
              <tr className="border-b border-black/10 text-xs uppercase text-ink/50">
                <th className="py-3">Invoice #</th>
                <th className="py-3">Date</th>
                <th className="py-3">Total</th>
                <th className="py-3">Status</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="py-3 font-medium">{inv.number}</td>
                  <td className="py-3 text-ink/60">{new Date(inv.date).toLocaleDateString()}</td>
                  <td className="py-3 font-semibold">${Number(inv.total).toFixed(2)}</td>
                  <td className="py-3 capitalize">{inv.status}</td>
                  <td className="py-3 text-right">
                    {inv.status !== "paid" ? (
                      <button
                        type="button"
                        onClick={() => payInvoice(inv.id)}
                        className="rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium text-white"
                      >
                        Pay Now
                      </button>
                    ) : (
                      <span className="text-xs text-emerald-700">Paid</span>
                    )}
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
