"use client";

import { useState } from "react";
import Link from "next/link";
import StorefrontShell from "@/components/storefront/StorefrontShell";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [resetToken, setResetToken] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    setMessage(data.message || "Request submitted.");
    if (data.resetToken) setResetToken(data.resetToken);
  };

  return (
    <StorefrontShell>
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-3xl border border-black/10 bg-white p-8">
          <h1 className="font-serif text-2xl font-semibold text-ink">Forgot Password</h1>
          <p className="mt-1 text-sm text-ink/60">Enter your email to receive a password reset link.</p>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="w-full rounded-xl border border-black/15 px-4 py-2.5 text-sm"
            />
            <button type="submit" className="w-full rounded-full bg-ink py-3 text-xs font-medium text-white">
              Send Reset Link
            </button>
          </form>
          {message && <p className="mt-4 text-xs text-emerald-700">{message}</p>}
          {resetToken && (
            <Link href={`/reset-password/${resetToken}`} className="mt-2 block text-xs text-ink underline">
              Reset Password Now
            </Link>
          )}
        </div>
      </div>
    </StorefrontShell>
  );
}
