import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import StorefrontShell from "@/components/storefront/StorefrontShell";

export default function OrderConfirmationPage({ params }) {
  const ref = decodeURIComponent(params.orderReference || "");
  return (
    <StorefrontShell>
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="rounded-3xl border border-black/10 bg-white p-10 shadow-neu">
          <CheckCircle2 size={48} className="mx-auto text-emerald-600" />
          <h1 className="mt-4 font-serif text-3xl font-semibold text-ink">Order Confirmed</h1>
          <p className="mt-2 text-sm text-ink/60">
            Thank you for your purchase. Your order reference is{" "}
            <span className="font-semibold text-ink">{ref}</span>.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/my/orders" className="rounded-full bg-ink px-6 py-3 text-xs font-medium text-white">
              View My Orders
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
