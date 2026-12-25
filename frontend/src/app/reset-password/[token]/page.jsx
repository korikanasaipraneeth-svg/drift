"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import StorefrontShell from "@/components/storefront/StorefrontShell";

export default function ResetPasswordPage({ params }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: params.token, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Reset failed");
      return;
    }
    setDone(true);
    setTimeout(() => router.push("/sign-in"), 1500);
  };

  return (
    <StorefrontShell>
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-3xl border border-black/10 bg-white p-8">
          <h1 className="font-serif text-2xl font-semibold text-ink">Reset Password</h1>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New password (min 8 chars)"
              className="w-full rounded-xl border border-black/15 px-4 py-2.5 text-sm"
            />
            {error && <p className="text-xs text-red-600">{error}</p>}
            {done && <p className="text-xs text-emerald-700">Password updated! Redirecting...</p>}
            <button type="submit" className="w-full rounded-full bg-ink py-3 text-xs font-medium text-white">
              Update Password
            </button>
          </form>
        </div>
      </div>
    </StorefrontShell>
  );
}
