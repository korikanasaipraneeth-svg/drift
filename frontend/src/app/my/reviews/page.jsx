"use client";

import { useEffect, useState } from "react";
import { Star, Trash2 } from "lucide-react";
import CustomerAccountLayout from "@/components/account/CustomerAccountLayout";

export default function MyReviewsPage() {
  const [reviews, setReviews] = useState([]);

  const load = async () => {
    const res = await fetch("/api/my/reviews", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setReviews(data.reviews || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id) => {
    const res = await fetch(`/api/my/reviews?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) load();
  };

  return (
    <CustomerAccountLayout title="My Reviews">
      <div className="space-y-4">
        {reviews.length === 0 ? (
          <div className="rounded-3xl border border-black/10 bg-white p-8 text-sm text-ink/60">
            You haven&apos;t submitted any product reviews yet.
          </div>
        ) : (
          reviews.map((r) => (
            <div key={r.id} className="flex items-start justify-between rounded-3xl border border-black/10 bg-white p-6">
              <div>
                <p className="font-semibold text-ink">{r.productName || r.productId}</p>
                <div className="mt-1 flex items-center gap-1 text-xs text-ink">
                  <Star size={12} fill="currentColor" /> {r.rating}/5
                </div>
                <p className="mt-2 text-sm text-ink/70">{r.comment}</p>
              </div>
              <button type="button" onClick={() => handleDelete(r.id)} className="text-ink/40 hover:text-red-600" aria-label="Delete review">
                <Trash2 size={16} />
              </button>
            </div>
          ))
        )}
      </div>
    </CustomerAccountLayout>
  );
}
