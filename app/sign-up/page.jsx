"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, User, Mail, Lock } from "lucide-react";

export default function SignUpPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email || !password) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        return;
      }
      setSubmitted(true);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f6f5f2] px-6 py-12 text-ink">
      <div className="w-full max-w-md rounded-3xl border border-black/10 bg-white/80 p-8 shadow-sm backdrop-blur-md">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-ink/60 transition-colors hover:text-ink"
        >
          <ArrowLeft size={14} />
          <span>Back to CRAFT WORLD</span>
        </Link>

        <h1 className="text-2xl font-semibold tracking-tight text-ink">Create Account</h1>
        <p className="mt-1.5 text-sm text-ink/60">
          Join CRAFT WORLD to save your favorites and track orders.
        </p>

        {submitted ? (
          <div className="mt-6 rounded-2xl border border-black/10 bg-black/[0.03] p-5 text-sm text-ink">
            <p className="font-medium">Welcome to CRAFT WORLD, {name}!</p>
            <p className="mt-1 text-xs text-ink/60">
              Your account ({email}) has been created.
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center justify-center rounded-full bg-ink px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-ink/85"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="name" className="block text-xs font-medium text-ink/80">
                Full Name
              </label>
              <div className="relative mt-1.5">
                <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40" />
                <input
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full rounded-full border border-black/15 bg-white py-2.5 pl-10 pr-4 text-sm text-ink outline-none transition-colors focus:border-ink"
                />
              </div>
            </div>

            <div>
              <label htmlFor="email" className="block text-xs font-medium text-ink/80">
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-full border border-black/15 bg-white py-2.5 pl-10 pr-4 text-sm text-ink outline-none transition-colors focus:border-ink"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-medium text-ink/80">
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40" />
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-full border border-black/15 bg-white py-2.5 pl-10 pr-4 text-sm text-ink outline-none transition-colors focus:border-ink"
                />
              </div>
            </div>

            <button
              type="submit"
              className="mt-2 w-full rounded-full bg-ink py-2.5 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:bg-ink/85"
            >
              Sign Up
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-ink/60">
          Already have an account?{" "}
          <Link href="/sign-in" className="font-semibold text-ink underline underline-offset-4">
            Sign In
          </Link>
        </p>
      </div>
    </main>
  );
}
