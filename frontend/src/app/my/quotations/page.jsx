"use client";

import Link from "next/link";

export default function MyQuotationsPage() {
  return (
    <div className="min-h-screen bg-[#f5f3ef] px-6 py-12 text-[#141414]">
      <div className="mx-auto max-w-4xl">
        <nav className="mb-6 text-xs text-[#141414]/60">
          <Link href="/" className="hover:underline">Home</Link> /{" "}
          <Link href="/my/account" className="hover:underline">My Account</Link> /{" "}
          <span className="text-[#141414]">My Quotations</span>
        </nav>
        <h1 className="text-2xl font-semibold tracking-tight">My Quotations</h1>
        <p className="mt-2 text-sm text-[#141414]/70">
          Active sales quotations and custom order proposals linked to your account.
        </p>
        <div className="mt-8 rounded-xl border border-black/10 bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-medium text-[#141414]">No active quotations</p>
          <p className="mt-1 text-xs text-[#141414]/60">
            Confirmed quotations automatically convert into orders in{" "}
            <Link href="/my/orders" className="underline">My Orders</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
