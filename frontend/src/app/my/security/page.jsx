"use client";

import { useState } from "react";
import CustomerAccountLayout from "@/components/account/CustomerAccountLayout";

export default function MySecurityPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    if (newPassword !== confirmPassword) {
      setErr("New passwords do not match.");
      return;
    }
    const res = await fetch("/api/my/security", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Could not update password");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setMsg("Password updated successfully.");
  };

  return (
    <CustomerAccountLayout title="Security Settings">
      <form onSubmit={handleSubmit} className="max-w-lg space-y-4 rounded-3xl border border-black/10 bg-white p-6">
        <h2 className="font-serif text-xl font-semibold">Change Password</h2>
        <input type="password" required placeholder="Current Password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="w-full rounded-xl border border-black/15 px-4 py-2.5 text-sm" />
        <input type="password" required minLength={8} placeholder="New Password (min 8 chars)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full rounded-xl border border-black/15 px-4 py-2.5 text-sm" />
        <input type="password" required minLength={8} placeholder="Confirm New Password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full rounded-xl border border-black/15 px-4 py-2.5 text-sm" />
        {err && <p className="text-xs text-red-600">{err}</p>}
        {msg && <p className="text-xs text-emerald-700">{msg}</p>}
        <button type="submit" className="rounded-full bg-ink px-6 py-3 text-xs font-medium text-white">Update Password</button>
      </form>
    </CustomerAccountLayout>
  );
}
