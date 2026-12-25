"use client";

import { useEffect, useState } from "react";
import CustomerAccountLayout from "@/components/account/CustomerAccountLayout";

export default function MyEwalletPage() {
  const [wallet, setWallet] = useState({ balance: 0, currency: "USD", transactions: [] });

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/my/ewallet", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.wallet) setWallet(data.wallet);
      }
    })();
  }, []);

  return (
    <CustomerAccountLayout title="My eWallet">
      <div className="space-y-6">
        <div className="rounded-3xl border border-black/10 bg-white p-6">
          <p className="text-xs uppercase tracking-wider text-ink/50">Available Balance</p>
          <p className="mt-2 font-serif text-4xl font-semibold text-ink">
            ${Number(wallet.balance || 0).toFixed(2)} <span className="text-base font-normal text-ink/50">{wallet.currency}</span>
          </p>
        </div>

        <div className="rounded-3xl border border-black/10 bg-white p-6">
          <h2 className="mb-4 font-serif text-xl font-semibold">Transaction History</h2>
          {(wallet.transactions || []).length === 0 ? (
            <p className="text-sm text-ink/60">No eWallet transactions yet.</p>
          ) : (
            <div className="divide-y divide-black/5 text-sm">
              {wallet.transactions.map((t) => (
                <div key={t.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-medium">{t.description}</p>
                    <p className="text-xs text-ink/50">{new Date(t.createdAt).toLocaleString()}</p>
                  </div>
                  <span className={`font-semibold ${t.type === "credit" ? "text-emerald-700" : "text-ink"}`}>
                    {t.type === "credit" ? "+" : "-"}${Number(t.amount).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </CustomerAccountLayout>
  );
}
