"use client";

import { useState } from "react";
import Link from "next/link";
import { Trash2, Bookmark, ArrowRight } from "lucide-react";
import StorefrontShell from "@/components/storefront/StorefrontShell";
import { useStorefront } from "@/context/StorefrontContext";

export default function CartPage() {
  const { cart, cartAction } = useStorefront();
  const [couponInput, setCouponInput] = useState("");
  const [giftInput, setGiftInput] = useState("");
  const [error, setError] = useState("");

  const handleAction = async (payload) => {
    setError("");
    try {
      await cartAction(payload);
    } catch (err) {
      setError(err.message);
    }
  };

  const items = cart?.items || [];
  const summary = cart?.summary || {};

  return (
    <StorefrontShell>
      <div className="mx-auto max-w-7xl px-4 py-10 md:px-8">
        <h1 className="mb-8 font-serif text-3xl font-semibold text-ink">Shopping Cart</h1>

        {error && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {items.length === 0 ? (
          <div className="rounded-3xl border border-black/10 bg-white p-12 text-center">
            <p className="font-serif text-2xl text-ink">Your cart is empty</p>
            <p className="mt-2 text-sm text-ink/60">Add items from the shop to get started.</p>
            <Link href="/shop" className="mt-5 inline-block rounded-full bg-ink px-6 py-3 text-xs font-medium text-white">
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-black/10 bg-white p-4 sm:flex-nowrap"
                >
                  <div className="flex items-center gap-4">
                    <img
                      src={item.image || "/images/placeholder-product.png"}
                      alt={item.name}
                      className="h-20 w-20 rounded-2xl object-cover"
                    />
                    <div>
                      <Link href={`/product/${item.slug}`} className="font-medium text-ink hover:underline">
                        {item.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-ink/50">
                        {item.variant?.color} · Size {item.variant?.size}
                      </p>
                      <p className="mt-1 text-sm font-semibold">${Number(item.unitPrice).toFixed(2)}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center rounded-full border border-black/15">
                      <button
                        type="button"
                        onClick={() => handleAction({ action: "update_qty", itemId: item.id, quantity: item.quantity - 1 })}
                        className="px-3 py-1.5 text-sm"
                      >
                        -
                      </button>
                      <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => handleAction({ action: "update_qty", itemId: item.id, quantity: item.quantity + 1 })}
                        className="px-3 py-1.5 text-sm"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAction({ action: "save_for_later", itemId: item.id })}
                      className="rounded-full p-2 text-ink/50 hover:bg-black/5 hover:text-ink"
                      title="Save for later"
                    >
                      <Bookmark size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction({ action: "remove", itemId: item.id })}
                      className="rounded-full p-2 text-ink/50 hover:bg-red-50 hover:text-red-600"
                      title="Remove"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Summary */}
            <div className="h-fit space-y-5 rounded-3xl border border-black/10 bg-white p-6">
              <h2 className="font-serif text-xl font-semibold text-ink">Order Summary</h2>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-ink/70">
                  <span>Subtotal</span>
                  <span>${Number(summary.subtotal || 0).toFixed(2)}</span>
                </div>
                {summary.discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount ({cart.appliedCoupon?.code})</span>
                    <span>-${Number(summary.discount).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-ink/70">
                  <span>Estimated Tax (8.5%)</span>
                  <span>${Number(summary.tax || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-ink/70">
                  <span>Shipping</span>
                  <span>{summary.shipping === 0 ? "Free" : `$${Number(summary.shipping).toFixed(2)}`}</span>
                </div>
                {summary.giftCardApplied > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Gift Card</span>
                    <span>-${Number(summary.giftCardApplied).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-black/10 pt-3 text-base font-semibold text-ink">
                  <span>Total</span>
                  <span>${Number(summary.total || 0).toFixed(2)}</span>
                </div>
              </div>

              {/* Coupon */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Promo code (e.g. DRIFT10)"
                  className="flex-1 rounded-full border border-black/15 px-4 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleAction({ action: "apply_coupon", code: couponInput })}
                  className="rounded-full border border-ink px-4 py-2 text-xs font-medium text-ink hover:bg-black/5"
                >
                  Apply
                </button>
              </div>

              {/* Gift Card */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={giftInput}
                  onChange={(e) => setGiftInput(e.target.value)}
                  placeholder="Gift card code"
                  className="flex-1 rounded-full border border-black/15 px-4 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleAction({ action: "apply_gift_card", code: giftInput })}
                  className="rounded-full border border-ink px-4 py-2 text-xs font-medium text-ink hover:bg-black/5"
                >
                  Redeem
                </button>
              </div>

              <Link
                href="/checkout"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-medium text-white hover:opacity-90"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        )}
      </div>
    </StorefrontShell>
  );
}
