"use client";

import { useEffect, useState, useCallback } from "react";
import CustomerAccountLayout from "@/components/account/CustomerAccountLayout";

export default function MyInvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (q.trim()) params.set("q", q.trim());
    if (status !== "all") params.set("status", status);
    const res = await fetch(`/api/my/invoices?${params.toString()}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setInvoices(data.invoices || []);
      if (data.pagination) setPagination(data.pagination);
    }
    setLoading(false);
  }, [page, q, status]);

  useEffect(() => {
    load();
  }, [load]);

  const payInvoice = async (id) => {
    const res = await fetch(`/api/my/invoices/${id}`, { method: "POST" });
    if (res.ok) load();
  };

  return (
    <CustomerAccountLayout title="My Invoices">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-black/10 bg-white p-4">
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            placeholder="Search invoice # or order..."
            className="w-full max-w-xs rounded-full border border-black/15 px-4 py-2 text-xs outline-none focus:border-ink"
          />
          <select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
            className="rounded-full border border-black/15 px-4 py-2 text-xs outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open</option>
            <option value="paid">Paid</option>
            <option value="overdue">Overdue</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-3xl border border-black/10 bg-white p-6">
          {loading ? (
            <p className="text-sm text-ink/60">Loading invoices...</p>
          ) : invoices.length === 0 ? (
            <p className="text-sm text-ink/60">No invoices available.</p>
          ) : (
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-black/10 text-xs uppercase text-ink/50">
                  <th className="py-3">Invoice #</th>
                  <th className="py-3">Date</th>
                  <th className="py-3">Due Date</th>
                  <th className="py-3">Total</th>
                  <th className="py-3">Outstanding</th>
                  <th className="py-3">Status</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-3 font-medium">{inv.number || inv.id}</td>
                    <td className="py-3 text-ink/60">
                      {new Date(inv.issuedAt || inv.date || inv.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 text-ink/60">
                      {inv.dueAt ? new Date(inv.dueAt).toLocaleDateString() : "—"}
                    </td>
                    <td className="py-3 font-semibold">${Number(inv.total || 0).toFixed(2)}</td>
                    <td className="py-3 text-ink/70">${Number(inv.outstanding ?? (inv.status === "paid" ? 0 : inv.total || 0)).toFixed(2)}</td>
                    <td className="py-3 capitalize">{inv.status}</td>
                    <td className="py-3 text-right space-x-2">
                      <a
                        href={`/api/my/invoices/${encodeURIComponent(inv.id)}/pdf`}
                        className="inline-block rounded-full border border-black/15 px-3 py-1 text-xs font-medium hover:bg-black/5"
                      >
                        PDF
                      </a>
                      {inv.status !== "paid" ? (
                        <button
                          type="button"
                          onClick={() => payInvoice(inv.id)}
                          className="rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium text-white"
                        >
                          Pay Now
                        </button>
                      ) : (
                        <span className="text-xs text-emerald-700">Paid</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {pagination.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-xs text-ink/60">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-full border border-black/15 px-3 py-1 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-full border border-black/15 px-3 py-1 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </CustomerAccountLayout>
  );
}
