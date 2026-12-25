"use client";

import { useState, useEffect } from "react";
import CustomerAccountLayout from "@/components/account/CustomerAccountLayout";
import { useStorefront } from "@/context/StorefrontContext";

export default function MyProfilePage() {
  const { user, refreshAuth } = useStorefront();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setPhone(user.phone || "");
    }
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaved(false);
    const res = await fetch("/api/my/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone }),
    });
    if (res.ok) {
      await refreshAuth();
      setSaved(true);
    }
  };

  return (
    <CustomerAccountLayout title="Personal Information">
      <form onSubmit={handleSave} className="max-w-lg space-y-4 rounded-3xl border border-black/10 bg-white p-6">
        <div>
          <label className="mb-1 block text-xs font-medium text-ink/60">Full Name</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-black/15 px-4 py-2.5 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-ink/60">Email Address</label>
          <input disabled value={user?.email || ""} className="w-full rounded-xl border border-black/10 bg-black/5 px-4 py-2.5 text-sm text-ink/60" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-ink/60">Phone Number</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-xl border border-black/15 px-4 py-2.5 text-sm" />
        </div>
        {saved && <p className="text-xs text-emerald-700">Profile updated successfully.</p>}
        <button type="submit" className="rounded-full bg-ink px-6 py-3 text-xs font-medium text-white">Save Changes</button>
      </form>
    </CustomerAccountLayout>
  );
}
