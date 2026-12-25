"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import CustomerAccountLayout from "@/components/account/CustomerAccountLayout";

export default function MyAddressesPage() {
  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState({ label: "Home", line1: "", city: "", state: "", postalCode: "", country: "US", isDefault: true });

  const load = async () => {
    const res = await fetch("/api/my/addresses", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setAddresses(data.addresses || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/my/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setForm({ label: "Home", line1: "", city: "", state: "", postalCode: "", country: "US", isDefault: false });
      load();
    }
  };

  const handleDelete = async (id) => {
    const res = await fetch(`/api/my/addresses/${id}`, { method: "DELETE" });
    if (res.ok) load();
  };

  return (
    <CustomerAccountLayout title="My Addresses">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          {addresses.length === 0 ? (
            <div className="rounded-3xl border border-black/10 bg-white p-6 text-sm text-ink/60">No saved addresses yet.</div>
          ) : (
            addresses.map((a) => (
              <div key={a.id} className="flex items-start justify-between rounded-3xl border border-black/10 bg-white p-5">
                <div>
                  <p className="font-semibold text-ink">{a.label} {a.isDefault && <span className="ml-2 rounded-full bg-ink px-2 py-0.5 text-[10px] text-white">Default</span>}</p>
                  <p className="mt-1 text-sm text-ink/70">{a.line1}</p>
                  <p className="text-xs text-ink/50">{a.city}, {a.state} {a.postalCode}, {a.country}</p>
                </div>
                <button type="button" onClick={() => handleDelete(a.id)} className="text-ink/40 hover:text-red-600" aria-label="Delete address">
                  <Trash2 size={16} />
                </button>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleAdd} className="h-fit space-y-3 rounded-3xl border border-black/10 bg-white p-6">
          <h2 className="font-serif text-xl font-semibold">Add New Address</h2>
          <input placeholder="Label (e.g. Home, Office)" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} className="w-full rounded-xl border border-black/15 px-4 py-2 text-sm" />
          <input required placeholder="Street Address" value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} className="w-full rounded-xl border border-black/15 px-4 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="rounded-xl border border-black/15 px-4 py-2 text-sm" />
            <input placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="rounded-xl border border-black/15 px-4 py-2 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="Postal Code" value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} className="rounded-xl border border-black/15 px-4 py-2 text-sm" />
            <input placeholder="Country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="rounded-xl border border-black/15 px-4 py-2 text-sm" />
          </div>
          <button type="submit" className="w-full rounded-full bg-ink py-3 text-xs font-medium text-white">Save Address</button>
        </form>
      </div>
    </CustomerAccountLayout>
  );
}
