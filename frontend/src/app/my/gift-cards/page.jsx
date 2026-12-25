"use client";

import { useEffect, useState } from "react";
import CustomerAccountLayout from "@/components/account/CustomerAccountLayout";

export default function MyGiftCardsPage() {
  const [giftCards, setGiftCards] = useState([]);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = async () => {
    const res = await fetch("/api/my/gift-cards", { cache: "no-store" });
    if (res.ok) setGiftCards((await res.json()).giftCards || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleRedeem = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    const res = await fetch("/api/my/gift-cards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Redemption failed");
      return;
    }
    setCode("");
    setMsg("Gift card redeemed to your eWallet!");
    load();
  };

  return (
    <CustomerAccountLayout title="Gift Cards">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form onSubmit={handleRedeem} className="h-fit space-y-4 rounded-3xl border border-black/10 bg-white p-6">
          <h2 className="font-serif text-xl font-semibold">Redeem a Gift Card</h2>
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Enter gift card code"
            className="w-full rounded-xl border border-black/15 px-4 py-2.5 text-sm"
          />
          {err && <p className="text-xs text-red-600">{err}</p>}
          {msg && <p className="text-xs text-emerald-700">{msg}</p>}
          <button type="submit" className="w-full rounded-full bg-ink py-3 text-xs font-medium text-white">
            Redeem to eWallet
          </button>
        </form>

        <div className="rounded-3xl border border-black/10 bg-white p-6">
          <h2 className="mb-4 font-serif text-xl font-semibold">My Gift Cards</h2>
          {giftCards.length === 0 ? (
            <p className="text-sm text-ink/60">No gift cards linked to your account.</p>
          ) : (
            <div className="space-y-3 text-sm">
              {giftCards.map((g) => (
                <div key={g.id} className="flex items-center justify-between rounded-2xl border border-black/10 p-4">
                  <div>
                    <p className="font-mono font-medium">{g.maskedCode}</p>
                    <p className="text-xs capitalize text-ink/50">{g.status}</p>
                  </div>
                  <p className="font-semibold">${Number(g.balance).toFixed(2)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </CustomerAccountLayout>
  );
}
