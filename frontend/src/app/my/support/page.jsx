"use client";

import { useEffect, useState } from "react";
import CustomerAccountLayout from "@/components/account/CustomerAccountLayout";

export default function MySupportPage() {
  const [tickets, setTickets] = useState([]);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("Order Inquiry");
  const [description, setDescription] = useState("");

  const load = async () => {
    const res = await fetch("/api/my/support", { cache: "no-store" });
    if (res.ok) setTickets((await res.json()).tickets || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/my/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject, category, description }),
    });
    if (res.ok) {
      setSubject("");
      setDescription("");
      load();
    }
  };

  return (
    <CustomerAccountLayout title="Customer Support">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          {tickets.length === 0 ? (
            <div className="rounded-3xl border border-black/10 bg-white p-6 text-sm text-ink/60">No support tickets yet.</div>
          ) : (
            tickets.map((t) => (
              <div key={t.id} className="rounded-3xl border border-black/10 bg-white p-5">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-ink">{t.reference} · {t.subject}</p>
                  <span className="rounded-full bg-black/5 px-2.5 py-0.5 text-xs capitalize">{t.status}</span>
                </div>
                <p className="mt-1 text-xs text-ink/50">{t.category}</p>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSubmit} className="h-fit space-y-4 rounded-3xl border border-black/10 bg-white p-6">
          <h2 className="font-serif text-xl font-semibold">Open Support Request</h2>
          <input required placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full rounded-xl border border-black/15 px-4 py-2.5 text-sm" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-xl border border-black/15 px-4 py-2.5 text-sm">
            <option>Order Inquiry</option>
            <option>Delivery & Tracking</option>
            <option>Returns & Refunds</option>
            <option>Account & Billing</option>
          </select>
          <textarea required rows={3} placeholder="Describe your issue..." value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border border-black/15 px-4 py-2.5 text-sm" />
          <button type="submit" className="w-full rounded-full bg-ink py-3 text-xs font-medium text-white">Submit Ticket</button>
        </form>
      </div>
    </CustomerAccountLayout>
  );
}
