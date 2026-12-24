"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Eye, EyeOff, Loader2 } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";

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

function getPasswordStrength(pw) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score;
}

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [newsletter, setNewsletter] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [navigating, setNavigating] = useState(false);
  const [error, setError] = useState("");

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email || !password) return;
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!agreeTerms) {
      setError("Please agree to the Terms and Conditions and Privacy Policy.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password, newsletter }),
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

  const handleSwitchToSignIn = (e) => {
    e.preventDefault();
    setNavigating(true);
    setTimeout(() => router.push("/sign-in"), 220);
  };

  return (
    <AuthShell
      imageSrc="https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=1200&q=85"
      imageAlt="DRIFT Private Client Membership camel trench coat"
      topRightLabel="MEMBERSHIP"
      eyebrow="DRIFT PRIVATE ACCESS"
      headline="Make Every Look Count."
      subheadline="Create your account and discover a world of effortless style."
      bottomCaption="Private Client Membership — Global Express Dispatch"
    >
      <div
        className={`transition-opacity duration-300 ${
          navigating ? "opacity-40" : "opacity-100"
        }`}
      >
        <h1 className="text-3xl font-semibold tracking-tight text-[#141414]">
          Create Your Account.
        </h1>
        <p className="mt-1.5 text-xs text-[#141414]/60">
          Join DRIFT and discover your personal style.
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-black/10 pb-3 text-[11px] text-[#141414]/65">
          <span className="inline-flex items-center gap-1">
            <Check size={11} /> Early Access
          </span>
          <span className="inline-flex items-center gap-1">
            <Check size={11} /> Saved Wishlist
          </span>
          <span className="inline-flex items-center gap-1">
            <Check size={11} /> Complimentary Returns
          </span>
        </div>

        {submitted ? (
          <div className="mt-6 rounded-xl border border-black/10 bg-white p-6 shadow-sm">
            <p className="text-sm font-semibold text-[#141414]">
              Welcome to DRIFT, {name}!
            </p>
            <p className="mt-1 text-xs text-[#141414]/60">
              Your account ({email}) has been created.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex w-full items-center justify-center rounded-md bg-[#0d0d0d] py-2.5 text-xs font-semibold text-white transition-all hover:bg-black/85"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            {error && (
              <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="name"
                className="block text-xs font-medium text-[#141414]/80"
              >
                Full name
              </label>
              <input
                id="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Elena Vance"
                className="mt-1 w-full rounded-md border border-black/15 bg-white px-3.5 py-2 text-xs text-[#141414] placeholder:text-[#141414]/35 outline-none transition-colors focus:border-[#141414]"
              />
            </div>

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
                className="mt-1 w-full rounded-md border border-black/15 bg-white px-3.5 py-2 text-xs text-[#141414] placeholder:text-[#141414]/35 outline-none transition-colors focus:border-[#141414]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="phone"
                  className="block text-xs font-medium text-[#141414]/80"
                >
                  Phone number
                </label>
                <span className="text-[11px] text-[#141414]/45">Optional</span>
              </div>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (555) 234-5678"
                className="mt-1 w-full rounded-md border border-black/15 bg-white px-3.5 py-2 text-xs text-[#141414] placeholder:text-[#141414]/35 outline-none transition-colors focus:border-[#141414]"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-medium text-[#141414]/80"
              >
                Password
              </label>
              <div className="relative mt-1">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full rounded-md border border-black/15 bg-white py-2 pl-3.5 pr-10 text-xs text-[#141414] placeholder:text-[#141414]/35 outline-none transition-colors focus:border-[#141414]"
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
              {/* Password strength bar */}
              <div className="mt-2 flex items-center gap-2">
                <div className="grid flex-1 grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4].map((level) => (
                    <span
                      key={level}
                      className={`h-1 rounded-full transition-colors duration-300 ${
                        strength >= level ? "bg-[#141414]" : "bg-black/10"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[10px] text-[#141414]/50">8+ chars</span>
              </div>
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-xs font-medium text-[#141414]/80"
              >
                Confirm password
              </label>
              <div className="relative mt-1">
                <input
                  id="confirmPassword"
                  type={showConfirm ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full rounded-md border border-black/15 bg-white py-2 pl-3.5 pr-10 text-xs text-[#141414] placeholder:text-[#141414]/35 outline-none transition-colors focus:border-[#141414]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#141414]/45 transition-colors hover:text-[#141414]"
                >
                  {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="space-y-2 pt-1 text-[11px] text-[#141414]/70">
              <label className="flex cursor-pointer items-start gap-2">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 rounded border-black/25 accent-[#141414]"
                />
                <span>
                  I agree to the{" "}
                  <Link href="/#contact" className="underline underline-offset-2">
                    Terms and Conditions
                  </Link>{" "}
                  and{" "}
                  <Link href="/#contact" className="underline underline-offset-2">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-2">
                <input
                  type="checkbox"
                  checked={newsletter}
                  onChange={(e) => setNewsletter(e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 rounded border-black/25 accent-[#141414]"
                />
                <span>
                  Send me private previews, new arrivals, and editorial lookbooks.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-md bg-[#0d0d0d] py-2.5 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-black/85 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Creating account...</span>
                </>
              ) : (
                <span>Create Account</span>
              )}
            </button>

            <div className="relative flex items-center py-1.5">
              <div className="flex-grow border-t border-black/10" />
              <span className="mx-3 text-[10px] font-medium tracking-widest text-[#141414]/45 uppercase">
                OR
              </span>
              <div className="flex-grow border-t border-black/10" />
            </div>

            <button
              type="button"
              onClick={() => setError("Google sign-up is coming soon. Please use email and password.")}
              className="flex w-full items-center justify-center gap-2.5 rounded-md border border-black/15 bg-white py-2.5 text-xs font-medium text-[#141414] transition-colors hover:bg-black/[0.03]"
            >
              <GoogleIcon />
              <span>Continue with Google</span>
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-xs text-[#141414]/60">
          Already have an account?{" "}
          <Link
            href="/sign-in"
            onClick={handleSwitchToSignIn}
            className="font-semibold text-[#141414] underline underline-offset-4"
          >
            Sign in.
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
