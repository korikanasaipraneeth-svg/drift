"use client";

import { useEffect, useState } from "react";
import CustomerAccountLayout from "@/components/account/CustomerAccountLayout";

export default function MyPaymentsPage() {
  const [payments, setPayments] = useState([]);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/my/payments", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setPayments(data.payments || []);
      }
    })();
  }, []);

  return (
    <CustomerAccountLayout title="My Payments">
      <div className="overflow-x-auto rounded-3xl border border-black/10 bg-white p-6">
        {payments.length === 0 ? (
          <p className="text-sm text-ink/60">No payment transactions recorded.</p>
        ) : (
          <table className="w-full min-w-[540px] text-left text-sm">
            <thead>
              <tr className="border-b border-black/10 text-xs uppercase text-ink/50">
                <th className="py-3">Reference</th>
                <th className="py-3">Date</th>
                <th className="py-3">Method</th>
                <th className="py-3">Amount</th>
                <th className="py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 font-medium">{p.reference}</td>
                  <td className="py-3 text-ink/60">{new Date(p.createdAt).toLocaleDateString()}</td>
                  <td className="py-3 capitalize">{p.method}</td>
                  <td className="py-3 font-semibold">${Number(p.amount).toFixed(2)}</td>
                  <td className="py-3 capitalize">{p.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </CustomerAccountLayout>
  );
}
