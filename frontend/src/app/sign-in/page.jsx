"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import { useStorefront } from "@/context/StorefrontContext";

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function SignInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshAuth } = useStorefront();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [navigating, setNavigating] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password || loading || submitted) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, rememberMe }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed. Please check your credentials.");
        return;
      }
      await refreshAuth();
      const nextPath = searchParams.get("next");
      router.replace(nextPath && nextPath.startsWith("/") ? nextPath : "/my/account");
      return;
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchToSignUp = (e) => {
    e.preventDefault();
    setNavigating(true);
    setTimeout(() => router.push("/sign-up"), 220);
  };

  return (
    <AuthShell
      imageSrc="https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1200&q=85"
      imageAlt="DRIFT Autumn/Winter editorial wool coat"
      topRightLabel="COLLECTION 04"
      eyebrow="EXPLORE. DISCOVER. EXPERIENCE."
      headline="Style Begins With You."
      subheadline="Discover pieces that define your individuality."
      bottomCaption="Autumn / Winter — Atelier Editorial"
    >
      <div
        className={`transition-opacity duration-300 ${
          navigating ? "opacity-40" : "opacity-100"
        }`}
      >
        <h1 className="text-3xl font-semibold tracking-tight text-[#141414]">
          Welcome back.
        </h1>
        <p className="mt-1.5 text-xs text-[#141414]/60">
          Sign in to continue your journey with DRIFT.
        </p>

        {submitted ? (
          <div className="mt-7 rounded-xl border border-black/10 bg-white p-6 shadow-sm">
            <p className="text-sm font-semibold text-[#141414]">
              Signed in as {email}
            </p>
            <p className="mt-1 text-xs text-[#141414]/60">
              You can now return to the store and continue shopping.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex w-full items-center justify-center rounded-md bg-[#0d0d0d] py-2.5 text-xs font-semibold text-white transition-all hover:bg-black/85"
            >
              Return to DRIFT
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            {error && (
              <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="block text-xs font-medium text-[#141414]/80"
              >
                Email address
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="mt-1.5 w-full rounded-md border border-black/15 bg-white px-3.5 py-2.5 text-xs text-[#141414] placeholder:text-[#141414]/35 outline-none transition-colors focus:border-[#141414]"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-medium text-[#141414]/80"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-md border border-black/15 bg-white py-2.5 pl-3.5 pr-10 text-xs text-[#141414] placeholder:text-[#141414]/35 outline-none transition-colors focus:border-[#141414]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#141414]/45 transition-colors hover:text-[#141414]"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2 text-[#141414]/75">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-black/25 accent-[#141414]"
                />
                <span>Remember me</span>
              </label>
              <Link
                href="/sign-in"
                className="text-[#141414]/70 underline underline-offset-4 transition-colors hover:text-[#141414]"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-md bg-[#0d0d0d] py-2.5 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-black/85 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </button>

            <div className="relative flex items-center py-2">
              <div className="flex-grow border-t border-black/10" />
              <span className="mx-3 text-[10px] font-medium tracking-widest text-[#141414]/45 uppercase">
                OR
              </span>
              <div className="flex-grow border-t border-black/10" />
            </div>

            <button
              type="button"
              onClick={() => setError("Google sign-in is coming soon. Please use email and password.")}
              className="flex w-full items-center justify-center gap-2.5 rounded-md border border-black/15 bg-white py-2.5 text-xs font-medium text-[#141414] transition-colors hover:bg-black/[0.03]"
            >
              <GoogleIcon />
              <span>Continue with Google</span>
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-[#141414]/60">
          New to DRIFT?{" "}
          <Link
            href="/sign-up"
            onClick={handleSwitchToSignUp}
            className="font-semibold text-[#141414] underline underline-offset-4"
          >
            Create an account.
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f5f3ef]" />}>
      <SignInContent />
    </Suspense>
  );
}
