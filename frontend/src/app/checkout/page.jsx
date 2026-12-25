"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import StorefrontShell from "@/components/storefront/StorefrontShell";
import { useStorefront } from "@/context/StorefrontContext";

export default function CheckoutPage() {
  const router = useRouter();
  const { user, cart, refreshCart } = useStorefront();

  const [customerInfo, setCustomerInfo] = useState({ name: "", email: "", phone: "" });
  const [deliveryAddress, setDeliveryAddress] = useState({
    line1: "",
    city: "",
    state: "",
    postalCode: "",
    country: "US",
  });
  const [sameBilling, setSameBilling] = useState(true);
  const [deliveryMethod, setDeliveryMethod] = useState("standard");
  const [preferredDeliveryDate, setPreferredDeliveryDate] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [simulatePayment, setSimulatePayment] = useState("success");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) {
      setCustomerInfo((prev) => ({
        name: prev.name || user.name || "",
        email: prev.email || user.email || "",
        phone: prev.phone || user.phone || "",
      }));
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerInfo,
          deliveryAddress,
          billingAddress: sameBilling ? deliveryAddress : deliveryAddress,
          deliveryMethod,
          preferredDeliveryDate,
          notes,
          paymentMethod,
          simulatePayment,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Checkout failed");
      await refreshCart();
      router.push(`/checkout/confirmation/${data.order.reference}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const items = cart?.items || [];
  const summary = cart?.summary || {};

  return (
    <StorefrontShell>
      <div className="mx-auto max-w-6xl px-4 py-10 md:px-8">
        <h1 className="mb-8 font-serif text-3xl font-semibold text-ink">Checkout</h1>

        {items.length === 0 ? (
          <div className="rounded-3xl border border-black/10 bg-white p-12 text-center">
            <p className="text-sm text-ink/60">Your cart is empty.</p>
            <Link href="/shop" className="mt-4 inline-block rounded-full bg-ink px-6 py-2.5 text-xs font-medium text-white">
              Return to Shop
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              {error && (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              {/* Step 1: Customer Info */}
              <section className="rounded-3xl border border-black/10 bg-white p-6">
                <h2 className="mb-4 font-serif text-xl font-semibold">1. Customer Information</h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <input
                    required
                    placeholder="Full Name"
                    value={customerInfo.name}
                    onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })}
                    className="rounded-xl border border-black/15 px-4 py-2.5 text-sm"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Email Address"
                    value={customerInfo.email}
                    onChange={(e) => setCustomerInfo({ ...customerInfo, email: e.target.value })}
                    className="rounded-xl border border-black/15 px-4 py-2.5 text-sm"
                  />
                  <input
                    placeholder="Phone Number"
                    value={customerInfo.phone}
                    onChange={(e) => setCustomerInfo({ ...customerInfo, phone: e.target.value })}
                    className="rounded-xl border border-black/15 px-4 py-2.5 text-sm sm:col-span-2"
                  />
                </div>
              </section>

              {/* Step 2: Delivery Address */}
              <section className="rounded-3xl border border-black/10 bg-white p-6">
                <h2 className="mb-4 font-serif text-xl font-semibold">2. Delivery & Billing Address</h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <input
                    required={deliveryMethod !== "pickup"}
                    placeholder="Street Address"
                    value={deliveryAddress.line1}
                    onChange={(e) => setDeliveryAddress({ ...deliveryAddress, line1: e.target.value })}
                    className="rounded-xl border border-black/15 px-4 py-2.5 text-sm sm:col-span-2"
                  />
                  <input
                    required={deliveryMethod !== "pickup"}
                    placeholder="City"
                    value={deliveryAddress.city}
                    onChange={(e) => setDeliveryAddress({ ...deliveryAddress, city: e.target.value })}
                    className="rounded-xl border border-black/15 px-4 py-2.5 text-sm"
                  />
                  <input
                    placeholder="State / Province"
                    value={deliveryAddress.state}
                    onChange={(e) => setDeliveryAddress({ ...deliveryAddress, state: e.target.value })}
                    className="rounded-xl border border-black/15 px-4 py-2.5 text-sm"
                  />
                  <input
                    required={deliveryMethod !== "pickup"}
                    placeholder="Postal Code"
                    value={deliveryAddress.postalCode}
                    onChange={(e) => setDeliveryAddress({ ...deliveryAddress, postalCode: e.target.value })}
                    className="rounded-xl border border-black/15 px-4 py-2.5 text-sm"
                  />
                  <input
                    placeholder="Country"
                    value={deliveryAddress.country}
                    onChange={(e) => setDeliveryAddress({ ...deliveryAddress, country: e.target.value })}
                    className="rounded-xl border border-black/15 px-4 py-2.5 text-sm"
                  />
                </div>
                <label className="mt-4 flex items-center gap-2 text-xs text-ink/70">
                  <input type="checkbox" checked={sameBilling} onChange={(e) => setSameBilling(e.target.checked)} />
                  Billing address same as delivery address
                </label>
              </section>

              {/* Step 3: Delivery Method */}
              <section className="rounded-3xl border border-black/10 bg-white p-6">
                <h2 className="mb-4 font-serif text-xl font-semibold">3. Delivery Method</h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    { id: "standard", label: "Standard Shipping", desc: "3-5 business days" },
                    { id: "express", label: "Express Air", desc: "1-2 business days ($18)" },
                    { id: "pickup", label: "Atelier Pickup", desc: "Free · New York" },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setDeliveryMethod(m.id)}
                      className={`rounded-2xl border p-4 text-left ${
                        deliveryMethod === m.id ? "border-ink bg-ink text-white" : "border-black/15 bg-white"
                      }`}
                    >
                      <p className="text-sm font-medium">{m.label}</p>
                      <p className={`mt-1 text-xs ${deliveryMethod === m.id ? "text-white/70" : "text-ink/50"}`}>{m.desc}</p>
                    </button>
                  ))}
                </div>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <input
                    type="date"
                    value={preferredDeliveryDate}
                    onChange={(e) => setPreferredDeliveryDate(e.target.value)}
                    className="rounded-xl border border-black/15 px-4 py-2 text-sm"
                  />
                  <input
                    placeholder="Order notes (optional)"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="rounded-xl border border-black/15 px-4 py-2 text-sm"
                  />
                </div>
              </section>

              {/* Step 4: Payment */}
              <section className="rounded-3xl border border-black/10 bg-white p-6">
                <h2 className="mb-4 font-serif text-xl font-semibold">4. Payment Method</h2>
                <div className="flex flex-wrap gap-3">
                  {["card", "ewallet", "bank_transfer"].map((pm) => (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setPaymentMethod(pm)}
                      className={`rounded-full border px-4 py-2 text-xs font-medium capitalize ${
                        paymentMethod === pm ? "border-ink bg-ink text-white" : "border-black/15 bg-white"
                      }`}
                    >
                      {pm.replace("_", " ")}
                    </button>
                  ))}
                </div>
                <div className="mt-4 flex items-center gap-3 text-xs text-ink/60">
                  <span>Sandbox Mode:</span>
                  <select
                    value={simulatePayment}
                    onChange={(e) => setSimulatePayment(e.target.value)}
                    className="rounded-lg border border-black/15 px-2.5 py-1 text-xs"
                  >
                    <option value="success">Simulate Payment Success</option>
                    <option value="fail">Simulate Payment Failure</option>
                  </select>
                </div>
              </section>
            </div>

            {/* Summary */}
            <div className="h-fit space-y-4 rounded-3xl border border-black/10 bg-white p-6">
              <h2 className="font-serif text-xl font-semibold">Order Summary</h2>
              <div className="space-y-2 border-b border-black/10 pb-4 text-xs">
                {items.map((i) => (
                  <div key={i.id} className="flex justify-between">
                    <span className="truncate pr-2">{i.quantity}x {i.name}</span>
                    <span className="font-medium">${Number(i.lineTotal).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-ink/70"><span>Subtotal</span><span>${Number(summary.subtotal || 0).toFixed(2)}</span></div>
                <div className="flex justify-between text-ink/70"><span>Tax</span><span>${Number(summary.tax || 0).toFixed(2)}</span></div>
                <div className="flex justify-between text-ink/70"><span>Shipping</span><span>${Number(summary.shipping || 0).toFixed(2)}</span></div>
                <div className="flex justify-between border-t border-black/10 pt-3 text-base font-semibold">
                  <span>Total</span><span>${Number(summary.total || 0).toFixed(2)}</span>
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-ink px-6 py-3.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                {submitting ? "Processing..." : "Place Order"}
              </button>
            </div>
          </form>
        )}
      </div>
    </StorefrontShell>
  );
}
