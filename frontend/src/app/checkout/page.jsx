"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import StorefrontShell from "@/components/storefront/StorefrontShell";
import { useStorefront } from "@/context/StorefrontContext";

const STEPS = [
  { id: 1, label: "Customer & Address" },
  { id: 2, label: "Delivery & Pickup" },
  { id: 3, label: "Details & Payment" },
];

export default function CheckoutPage() {
  const router = useRouter();
  const { user, cart, refreshCart } = useStorefront();

  const [step, setStep] = useState(1);
  const [customerInfo, setCustomerInfo] = useState({ name: "", email: "", phone: "" });
  const [deliveryAddress, setDeliveryAddress] = useState({
    line1: "",
    line2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "US",
  });
  const [sameBilling, setSameBilling] = useState(true);
  const [billingAddress, setBillingAddress] = useState({
    line1: "",
    line2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "US",
  });
  const [deliveryMethod, setDeliveryMethod] = useState("standard");
  const [pickupLocation, setPickupLocation] = useState("");
  const [preferredDeliveryDate, setPreferredDeliveryDate] = useState("");
  const [customFieldsValues, setCustomFieldsValues] = useState({});
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [simulatePayment, setSimulatePayment] = useState("success");
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `idem-${Date.now()}`
  );

  const [options, setOptions] = useState({
    deliveryDates: [],
    pickupLocations: [],
    customFields: [],
    savedAddresses: [],
    invoiceEligibility: { eligible: false },
    shipping: { shippingCost: 0 },
    tax: { totalTax: 0 },
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  useEffect(() => {
    if (user) {
      setCustomerInfo((prev) => ({
        name: prev.name || user.name || "",
        email: prev.email || user.email || "",
        phone: prev.phone || user.phone || "",
      }));
    }
  }, [user]);

  const subtotal = Number(cart?.summary?.subtotal || 0);

  const loadOptions = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        deliveryMethod,
        subtotal: String(subtotal),
        country: deliveryAddress.country || "US",
        state: deliveryAddress.state || "",
      });
      const res = await fetch(`/api/checkout/options?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setOptions(data);
        if (deliveryMethod === "pickup" && !pickupLocation && data.pickupLocations?.length > 0) {
          setPickupLocation(data.pickupLocations[0].id);
        }
      }
    } catch {
      // Non-blocking options fetch
    }
  }, [deliveryMethod, subtotal, deliveryAddress.country, deliveryAddress.state, pickupLocation]);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  const validateStep = (targetStep) => {
    setError("");
    if (targetStep > 1) {
      if (!customerInfo.name.trim() || !customerInfo.email.trim()) {
        setError("Full name and email address are required.");
        return false;
      }
      if (deliveryMethod !== "pickup") {
        if (!deliveryAddress.line1.trim() || !deliveryAddress.city.trim() || !deliveryAddress.postalCode.trim()) {
          setError("Street address, city, and postal code are required.");
          return false;
        }
      }
      if (!sameBilling && (!billingAddress.line1.trim() || !billingAddress.city.trim() || !billingAddress.postalCode.trim())) {
        setError("Billing address street, city, and postal code are required.");
        return false;
      }
    }
    if (targetStep > 2) {
      if (deliveryMethod === "pickup" && !pickupLocation) {
        setError("Please select a store pickup location.");
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(step + 1)) setStep((s) => Math.min(3, s + 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep(3)) return;
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-idempotency-key": idempotencyKey,
        },
        body: JSON.stringify({
          customerInfo,
          deliveryAddress,
          billingAddress: sameBilling ? deliveryAddress : billingAddress,
          deliveryMethod,
          pickupLocation: deliveryMethod === "pickup" ? pickupLocation : undefined,
          preferredDeliveryDate: preferredDeliveryDate || undefined,
          customFields: customFieldsValues,
          notes,
          paymentMethod,
          simulatePayment,
          idempotencyKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Checkout failed");
      await refreshCart();
      setConfirmedOrder(data.order);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const items = cart?.items || [];
  const summary = cart?.summary || {};
  const estimatedShipping = Number(options.shipping?.shippingCost ?? summary.shipping ?? 0);
  const estimatedTax = Number(options.tax?.totalTax ?? summary.tax ?? 0);
  const estimatedTotal = Math.max(
    0,
    Number(summary.subtotal || 0) - Number(summary.discount || 0) - Number(summary.giftCardApplied || 0) + estimatedShipping + estimatedTax
  );

  if (confirmedOrder) {
    const trackUrl = confirmedOrder.guestToken
      ? `/my/orders/${confirmedOrder.id}?token=${encodeURIComponent(confirmedOrder.guestToken)}`
      : `/my/orders/${confirmedOrder.id}`;
    return (
      <StorefrontShell>
        <div className="mx-auto max-w-2xl px-4 py-16 text-center">
          <div className="rounded-3xl border border-black/10 bg-white p-10 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">Order Confirmed</p>
            <h1 className="mt-2 font-serif text-3xl font-semibold text-ink">
              Thank you, {confirmedOrder.customerName}
            </h1>
            <p className="mt-2 text-sm text-ink/70">
              Order Reference: <span className="font-mono font-semibold text-ink">{confirmedOrder.reference}</span>
            </p>
            <p className="mt-1 text-sm text-ink/60">
              Total Paid: <span className="font-semibold text-ink">${Number(confirmedOrder.total || 0).toFixed(2)}</span>
            </p>
            {confirmedOrder.preferredDeliveryDate && (
              <p className="mt-2 text-xs text-ink/60">
                Scheduled Date: <span className="font-medium text-ink">{confirmedOrder.preferredDeliveryDate}</span>
              </p>
            )}
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href={trackUrl} className="rounded-full bg-ink px-6 py-3 text-xs font-medium text-white">
                Track Order
              </Link>
              <Link href="/shop" className="rounded-full border border-black/15 px-6 py-3 text-xs font-medium text-ink">
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </StorefrontShell>
    );
  }

  return (
    <StorefrontShell>
      <div className="mx-auto max-w-7xl px-4 py-10 md:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-serif text-3xl font-semibold text-ink">Checkout</h1>
          <div className="flex items-center gap-2">
            {STEPS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => (s.id < step || validateStep(s.id)) && setStep(s.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                  step === s.id
                    ? "bg-ink text-white"
                    : step > s.id
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-black/5 text-ink/60"
                }`}
              >
                {s.id}. {s.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {items.length === 0 ? (
          <div className="rounded-3xl border border-black/10 bg-white p-12 text-center">
            <p className="font-serif text-2xl text-ink">Your cart is empty</p>
            <Link href="/shop" className="mt-4 inline-block rounded-full bg-ink px-6 py-3 text-xs font-medium text-white">
              Return to Shop
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              {step === 1 && (
                <div className="space-y-6 rounded-3xl border border-black/10 bg-white p-6">
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-ink">1. Customer Information</h2>
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <input
                        type="text"
                        placeholder="Full Name *"
                        value={customerInfo.name}
                        onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })}
                        className="rounded-xl border border-black/15 px-4 py-2.5 text-sm"
                        required
                      />
                      <input
                        type="email"
                        placeholder="Email Address *"
                        value={customerInfo.email}
                        onChange={(e) => setCustomerInfo({ ...customerInfo, email: e.target.value })}
                        className="rounded-xl border border-black/15 px-4 py-2.5 text-sm"
                        required
                      />
                      <input
                        type="tel"
                        placeholder="Phone Number"
                        value={customerInfo.phone}
                        onChange={(e) => setCustomerInfo({ ...customerInfo, phone: e.target.value })}
                        className="rounded-xl border border-black/15 px-4 py-2.5 text-sm sm:col-span-2"
                      />
                    </div>
                  </div>

                  <div>
                    <h3 className="font-serif text-lg font-semibold text-ink">Shipping Address</h3>
                    {options.savedAddresses?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {options.savedAddresses.map((addr) => (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() =>
                              setDeliveryAddress({
                                line1: addr.line1 || "",
                                line2: addr.line2 || "",
                                city: addr.city || "",
                                state: addr.state || "",
                                postalCode: addr.postalCode || "",
                                country: addr.country || "US",
                              })
                            }
                            className="rounded-full border border-black/15 px-3 py-1 text-xs hover:bg-black/5"
                          >
                            Use {addr.label || addr.city}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <input
                        type="text"
                        placeholder="Street Address *"
                        value={deliveryAddress.line1}
                        onChange={(e) => setDeliveryAddress({ ...deliveryAddress, line1: e.target.value })}
                        className="rounded-xl border border-black/15 px-4 py-2.5 text-sm sm:col-span-2"
                      />
                      <input
                        type="text"
                        placeholder="Apartment, Suite, etc. (Optional)"
                        value={deliveryAddress.line2}
                        onChange={(e) => setDeliveryAddress({ ...deliveryAddress, line2: e.target.value })}
                        className="rounded-xl border border-black/15 px-4 py-2.5 text-sm sm:col-span-2"
                      />
                      <input
                        type="text"
                        placeholder="City *"
                        value={deliveryAddress.city}
                        onChange={(e) => setDeliveryAddress({ ...deliveryAddress, city: e.target.value })}
                        className="rounded-xl border border-black/15 px-4 py-2.5 text-sm"
                      />
                      <input
                        type="text"
                        placeholder="State / Province"
                        value={deliveryAddress.state}
                        onChange={(e) => setDeliveryAddress({ ...deliveryAddress, state: e.target.value })}
                        className="rounded-xl border border-black/15 px-4 py-2.5 text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Postal Code *"
                        value={deliveryAddress.postalCode}
                        onChange={(e) => setDeliveryAddress({ ...deliveryAddress, postalCode: e.target.value })}
                        className="rounded-xl border border-black/15 px-4 py-2.5 text-sm"
                      />
                      <select
                        value={deliveryAddress.country}
                        onChange={(e) => setDeliveryAddress({ ...deliveryAddress, country: e.target.value })}
                        className="rounded-xl border border-black/15 px-4 py-2.5 text-sm"
                      >
                        <option value="US">United States</option>
                        <option value="IN">India</option>
                        <option value="GB">United Kingdom</option>
                        <option value="CA">Canada</option>
                      </select>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-sm text-ink/80">
                    <input
                      type="checkbox"
                      checked={sameBilling}
                      onChange={(e) => setSameBilling(e.target.checked)}
                    />
                    Billing address is the same as shipping address
                  </label>

                  {!sameBilling && (
                    <div className="grid grid-cols-1 gap-4 border-t border-black/10 pt-4 sm:grid-cols-2">
                      <h3 className="font-serif text-lg font-semibold text-ink sm:col-span-2">Billing Address</h3>
                      <input
                        type="text"
                        placeholder="Billing Street Address *"
                        value={billingAddress.line1}
                        onChange={(e) => setBillingAddress({ ...billingAddress, line1: e.target.value })}
                        className="rounded-xl border border-black/15 px-4 py-2.5 text-sm sm:col-span-2"
                      />
                      <input
                        type="text"
                        placeholder="City *"
                        value={billingAddress.city}
                        onChange={(e) => setBillingAddress({ ...billingAddress, city: e.target.value })}
                        className="rounded-xl border border-black/15 px-4 py-2.5 text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Postal Code *"
                        value={billingAddress.postalCode}
                        onChange={(e) => setBillingAddress({ ...billingAddress, postalCode: e.target.value })}
                        className="rounded-xl border border-black/15 px-4 py-2.5 text-sm"
                      />
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleNext}
                      className="rounded-full bg-ink px-6 py-3 text-xs font-medium text-white"
                    >
                      Continue to Delivery
                    </button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6 rounded-3xl border border-black/10 bg-white p-6">
                  <h2 className="font-serif text-xl font-semibold text-ink">2. Delivery & Store Pickup</h2>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {[
                      { id: "standard", label: "Standard Delivery", desc: "3–5 business days" },
                      { id: "express", label: "Express Courier", desc: "1–2 business days" },
                      { id: "pickup", label: "Store Pickup", desc: "Collect at Atelier" },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setDeliveryMethod(m.id)}
                        className={`rounded-2xl border p-4 text-left transition ${
                          deliveryMethod === m.id ? "border-ink bg-ink/5" : "border-black/10 hover:border-black/30"
                        }`}
                      >
                        <p className="text-sm font-semibold text-ink">{m.label}</p>
                        <p className="text-xs text-ink/60">{m.desc}</p>
                      </button>
                    ))}
                  </div>

                  {deliveryMethod === "pickup" && (
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold text-ink">Select Pickup Location</h3>
                      {options.pickupLocations.map((loc) => (
                        <label
                          key={loc.id}
                          className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 ${
                            pickupLocation === loc.id ? "border-ink bg-ink/5" : "border-black/10"
                          }`}
                        >
                          <input
                            type="radio"
                            name="pickupLocation"
                            checked={pickupLocation === loc.id}
                            onChange={() => setPickupLocation(loc.id)}
                            className="mt-1"
                          />
                          <div>
                            <p className="text-sm font-semibold text-ink">{loc.name}</p>
                            <p className="text-xs text-ink/70">{loc.address}</p>
                            <p className="mt-1 text-xs text-ink/50">{loc.openingHours}</p>
                            {loc.instructions && (
                              <p className="mt-1 text-xs italic text-ink/60">{loc.instructions}</p>
                            )}
                          </div>
                        </label>
                      ))}
                    </div>
                  )}

                  {options.deliveryDates?.length > 0 && (
                    <div>
                      <label className="block text-sm font-semibold text-ink">
                        Preferred {deliveryMethod === "pickup" ? "Pickup" : "Delivery"} Date
                      </label>
                      <select
                        value={preferredDeliveryDate}
                        onChange={(e) => setPreferredDeliveryDate(e.target.value)}
                        className="mt-2 w-full rounded-xl border border-black/15 px-4 py-2.5 text-sm"
                      >
                        <option value="">Earliest available date</option>
                        {options.deliveryDates
                          .filter((d) => d.available)
                          .map((d) => (
                            <option key={d.date} value={d.date}>
                              {d.label} ({d.remainingCapacity} slots left)
                            </option>
                          ))}
                      </select>
                    </div>
                  )}

                  <div className="flex justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="rounded-full border border-black/15 px-6 py-3 text-xs font-medium text-ink"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      className="rounded-full bg-ink px-6 py-3 text-xs font-medium text-white"
                    >
                      Continue to Payment
                    </button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-6 rounded-3xl border border-black/10 bg-white p-6">
                  <h2 className="font-serif text-xl font-semibold text-ink">3. Additional Details & Payment</h2>

                  {options.customFields?.length > 0 && (
                    <div className="space-y-4">
                      {options.customFields.map((field) => (
                        <div key={field.id}>
                          <label className="block text-xs font-medium text-ink/80">
                            {field.label} {field.required && <span className="text-red-600">*</span>}
                          </label>
                          {field.type === "textarea" ? (
                            <textarea
                              value={customFieldsValues[field.key] || ""}
                              onChange={(e) =>
                                setCustomFieldsValues({ ...customFieldsValues, [field.key]: e.target.value })
                              }
                              required={field.required}
                              className="mt-1 w-full rounded-xl border border-black/15 px-4 py-2.5 text-sm"
                              rows={2}
                            />
                          ) : (
                            <input
                              type={field.type || "text"}
                              value={customFieldsValues[field.key] || ""}
                              onChange={(e) =>
                                setCustomFieldsValues({ ...customFieldsValues, [field.key]: e.target.value })
                              }
                              required={field.required}
                              className="mt-1 w-full rounded-xl border border-black/15 px-4 py-2.5 text-sm"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-ink/80">Order Notes (Optional)</label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-black/15 px-4 py-2.5 text-sm"
                      rows={2}
                    />
                  </div>

                  <div className="space-y-3 border-t border-black/10 pt-4">
                    <h3 className="text-sm font-semibold text-ink">Payment Method</h3>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("card")}
                        className={`rounded-2xl border p-3 text-left text-sm ${
                          paymentMethod === "card" ? "border-ink bg-ink/5 font-semibold" : "border-black/10"
                        }`}
                      >
                        Credit / Debit Card
                      </button>
                      {options.invoiceEligibility?.eligible && (
                        <button
                          type="button"
                          onClick={() => setPaymentMethod("invoice")}
                          className={`rounded-2xl border p-3 text-left text-sm ${
                            paymentMethod === "invoice" ? "border-ink bg-ink/5 font-semibold" : "border-black/10"
                          }`}
                        >
                          Pay on Invoice
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-ink/60">
                      <span>Sandbox Mode:</span>
                      <select
                        value={simulatePayment}
                        onChange={(e) => setSimulatePayment(e.target.value)}
                        className="rounded-lg border border-black/15 px-2 py-1 text-xs"
                      >
                        <option value="success">Simulate Success</option>
                        <option value="fail">Simulate Payment Failure</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="rounded-full border border-black/15 px-6 py-3 text-xs font-medium text-ink"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="rounded-full bg-ink px-8 py-3 text-xs font-medium text-white disabled:opacity-50"
                    >
                      {submitting ? "Processing..." : `Place Order ($${estimatedTotal.toFixed(2)})`}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="h-fit rounded-3xl border border-black/10 bg-white p-6">
              <h2 className="font-serif text-lg font-semibold text-ink">Order Summary</h2>
              <div className="mt-4 space-y-3">
                {items.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span className="text-ink/80">
                      {item.name} × {item.quantity}
                    </span>
                    <span className="font-medium text-ink">${Number(item.lineTotal).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 space-y-2 border-t border-black/10 pt-4 text-sm">
                <div className="flex justify-between text-ink/70">
                  <span>Subtotal</span>
                  <span>${Number(summary.subtotal || 0).toFixed(2)}</span>
                </div>
                {Number(summary.discount || 0) > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span>-${Number(summary.discount).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-ink/70">
                  <span>Shipping</span>
                  <span>${estimatedShipping.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-ink/70">
                  <span>Tax</span>
                  <span>${estimatedTax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-t border-black/10 pt-2 text-base font-semibold text-ink">
                  <span>Total</span>
                  <span>${estimatedTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </form>
        )}
      </div>
    </StorefrontShell>
  );
}
