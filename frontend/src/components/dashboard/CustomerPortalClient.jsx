"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  User,
  Package,
  Heart,
  MapPin,
  CreditCard,
  RotateCcw,
  Star,
  Bell,
  LogOut,
  Store,
  Trash2,
} from "lucide-react";

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "orders", label: "My Orders & Tracking", icon: Package },
  { id: "wishlist", label: "Wishlist", icon: Heart },
  { id: "addresses", label: "Addresses", icon: MapPin },
  { id: "payments", label: "Payments & Invoices", icon: CreditCard },
  { id: "returns", label: "Returns & Refunds", icon: RotateCcw },
  { id: "reviews", label: "Reviews", icon: Star },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "profile", label: "Profile & Settings", icon: User },
];

const TRACKING_STEPS = ["confirmed", "processing", "packed", "shipped", "out_for_delivery", "delivered"];

export default function CustomerPortalClient({ user }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("overview");
  const [portal, setPortal] = useState(null);
  const [toast, setToast] = useState(null);

  const [addrForm, setAddrForm] = useState({ label: "Home", line1: "", city: "", postalCode: "", country: "US" });
  const [returnForm, setReturnForm] = useState({ orderId: "", reason: "" });
  const [profileForm, setProfileForm] = useState({ name: user.name || "", phone: "" });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const loadPortal = useCallback(async () => {
    const res = await fetch("/api/customer/portal");
    if (res.ok) {
      const data = await res.json();
      setPortal(data);
      if (data.profile) {
        setProfileForm({ name: data.profile.name || "", phone: data.profile.phone || "" });
      }
    }
  }, []);

  useEffect(() => {
    loadPortal();
  }, [loadPortal]);

  const postAction = async (payload, msg) => {
    const res = await fetch("/api/customer/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      showToast(msg);
      loadPortal();
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/sign-in");
  };

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#111111]">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#0F6B50] px-4 py-2.5 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* Minimal Top Bar */}
      <header className="border-b border-[#E7E2D8] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="text-sm font-bold tracking-widest uppercase">
            DRIFT <span className="text-[#D4AF37]">ATELIER</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/" className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2D8] px-3 py-1.5 text-xs font-medium hover:bg-[#FAF8F3]">
              <Store className="h-3.5 w-3.5" /> Continue Shopping
            </Link>
            <button onClick={handleLogout} className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-black/85">
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-4">
          {/* Customer Navigation */}
          <aside className="space-y-1">
            <div className="mb-4 rounded-xl border border-[#E7E2D8] bg-white p-4">
              <p className="text-xs text-[#6B7280]">Welcome back,</p>
              <p className="text-sm font-bold">{portal?.profile?.name || user.name}</p>
              <p className="text-[11px] text-[#6B7280]">{user.email}</p>
            </div>
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-medium transition-colors ${
                    active ? "bg-[#111111] text-white" : "text-[#111111] hover:bg-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </aside>

          {/* Main Content */}
          <main className="lg:col-span-3 space-y-6">
            {!portal ? (
              <div className="rounded-xl border border-[#E7E2D8] bg-white p-8 text-center text-xs text-[#6B7280]">
                Loading your account...
              </div>
            ) : (
              <>
                {activeTab === "overview" && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                      <div className="rounded-xl border border-[#E7E2D8] bg-white p-4">
                        <p className="text-[11px] uppercase text-[#6B7280]">Total Orders</p>
                        <p className="mt-1 text-2xl font-bold">{portal.orders.length}</p>
                      </div>
                      <div className="rounded-xl border border-[#E7E2D8] bg-white p-4">
                        <p className="text-[11px] uppercase text-[#6B7280]">Pending</p>
                        <p className="mt-1 text-2xl font-bold">{portal.orders.filter((o) => o.status !== "delivered" && o.status !== "cancelled").length}</p>
                      </div>
                      <div className="rounded-xl border border-[#E7E2D8] bg-white p-4">
                        <p className="text-[11px] uppercase text-[#6B7280]">Delivered</p>
                        <p className="mt-1 text-2xl font-bold text-[#0F6B50]">{portal.orders.filter((o) => o.status === "delivered").length}</p>
                      </div>
                      <div className="rounded-xl border border-[#E7E2D8] bg-white p-4">
                        <p className="text-[11px] uppercase text-[#6B7280]">Wishlist</p>
                        <p className="mt-1 text-2xl font-bold">{portal.wishlist.length}</p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#E7E2D8] bg-white p-5">
                      <h3 className="text-sm font-bold">Recommended For You</h3>
                      <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        {portal.recommendedProducts.map((p) => (
                          <div key={p.id} className="flex items-center justify-between rounded-lg border border-[#E7E2D8] p-3 text-xs">
                            <div>
                              <p className="font-semibold">{p.name}</p>
                              <p className="text-[#6B7280]">${p.salePrice}</p>
                            </div>
                            <button
                              onClick={() => postAction({ action: "toggle_wishlist", productId: p.id }, "Wishlist updated")}
                              className="rounded-full border border-[#E7E2D8] p-2 hover:bg-[#FAF8F3]"
                              aria-label="Toggle wishlist"
                            >
                              <Heart className="h-3.5 w-3.5 text-[#D4AF37]" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "orders" && (
                  <div className="space-y-4">
                    <h2 className="text-base font-bold">My Orders & Tracking</h2>
                    {portal.orders.map((o) => {
                      const stepIdx = TRACKING_STEPS.indexOf(o.deliveryStatus || o.status);
                      return (
                        <div key={o.id} className="rounded-xl border border-[#E7E2D8] bg-white p-5 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-bold">{o.id}</p>
                              <p className="text-xs text-[#6B7280]">{new Date(o.createdAt).toLocaleDateString()}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-bold">${o.total.toFixed(2)}</p>
                              <span className="rounded-full bg-[#FAF8F3] border border-[#E7E2D8] px-2.5 py-0.5 text-[11px] capitalize">{o.status}</span>
                            </div>
                          </div>
                          <div className="grid grid-cols-6 gap-1 pt-2">
                            {TRACKING_STEPS.map((st, idx) => (
                              <div key={st} className="text-center">
                                <div className={`h-1.5 rounded-full ${idx <= stepIdx ? "bg-[#0F6B50]" : "bg-[#E7E2D8]"}`} />
                                <p className="mt-1 text-[10px] capitalize text-[#6B7280]">{st.replace(/_/g, " ")}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {activeTab === "wishlist" && (
                  <div className="space-y-4">
                    <h2 className="text-base font-bold">My Wishlist ({portal.wishlist.length})</h2>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {portal.wishlist.map((p) => (
                        <div key={p.id} className="flex items-center justify-between rounded-xl border border-[#E7E2D8] bg-white p-4 text-xs">
                          <div>
                            <p className="font-semibold">{p.name}</p>
                            <p className="text-[#6B7280]">${p.salePrice} • {p.stockQty > 0 ? "In Stock" : "Out of Stock"}</p>
                          </div>
                          <button
                            onClick={() => postAction({ action: "toggle_wishlist", productId: p.id }, "Removed from wishlist")}
                            className="text-[#B42318] hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === "addresses" && (
                  <div className="space-y-4">
                    <h2 className="text-base font-bold">My Addresses</h2>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        postAction({ action: "add_address", ...addrForm }, "Address saved");
                        setAddrForm({ label: "Home", line1: "", city: "", postalCode: "", country: "US" });
                      }}
                      className="grid gap-3 rounded-xl border border-[#E7E2D8] bg-white p-4 sm:grid-cols-4"
                    >
                      <input required placeholder="Street Address" value={addrForm.line1} onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })} className="rounded border border-[#E7E2D8] px-2.5 py-1.5 text-xs sm:col-span-2" />
                      <input required placeholder="City" value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} className="rounded border border-[#E7E2D8] px-2.5 py-1.5 text-xs" />
                      <button type="submit" className="rounded bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white">Add Address</button>
                    </form>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {portal.addresses.map((a) => (
                        <div key={a.id} className="flex items-start justify-between rounded-xl border border-[#E7E2D8] bg-white p-4 text-xs">
                          <div>
                            <p className="font-bold">{a.label}</p>
                            <p className="text-[#6B7280]">{a.line1}, {a.city} {a.postalCode}</p>
                          </div>
                          <button onClick={() => postAction({ action: "delete_address", addressId: a.id }, "Address deleted")} className="text-[#B42318]">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === "payments" && (
                  <div className="space-y-4">
                    <h2 className="text-base font-bold">Payments & Invoices</h2>
                    <div className="space-y-3">
                      {portal.payments.map((p) => (
                        <div key={p.id} className="flex items-center justify-between rounded-xl border border-[#E7E2D8] bg-white p-4 text-xs">
                          <div>
                            <p className="font-semibold">Order {p.orderId} • {p.method}</p>
                            <p className="text-[#6B7280]">{new Date(p.createdAt).toLocaleDateString()}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold">${p.amount.toFixed(2)}</p>
                            <span className="capitalize text-[#0F6B50]">{p.status}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === "returns" && (
                  <div className="space-y-4">
                    <h2 className="text-base font-bold">Returns & Refunds</h2>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        postAction({ action: "request_return", ...returnForm }, "Return requested");
                        setReturnForm({ orderId: "", reason: "" });
                      }}
                      className="grid gap-3 rounded-xl border border-[#E7E2D8] bg-white p-4 sm:grid-cols-3"
                    >
                      <select required value={returnForm.orderId} onChange={(e) => setReturnForm({ ...returnForm, orderId: e.target.value })} className="rounded border border-[#E7E2D8] px-2.5 py-1.5 text-xs">
                        <option value="">Select Order...</option>
                        {portal.orders.map((o) => <option key={o.id} value={o.id}>{o.id}</option>)}
                      </select>
                      <input required placeholder="Reason for return" value={returnForm.reason} onChange={(e) => setReturnForm({ ...returnForm, reason: e.target.value })} className="rounded border border-[#E7E2D8] px-2.5 py-1.5 text-xs" />
                      <button type="submit" className="rounded bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white">Request Return</button>
                    </form>
                    {portal.returns.map((r) => (
                      <div key={r.id} className="rounded-xl border border-[#E7E2D8] bg-white p-4 text-xs flex justify-between">
                        <div>
                          <p className="font-semibold">{r.id} — {r.productName}</p>
                          <p className="text-[#6B7280]">{r.reason}</p>
                        </div>
                        <span className="capitalize font-semibold">{r.status}</span>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === "reviews" && (
                  <div className="space-y-3">
                    <h2 className="text-base font-bold">My Reviews ({portal.reviews.length})</h2>
                    {portal.reviews.map((r) => (
                      <div key={r.id} className="rounded-xl border border-[#E7E2D8] bg-white p-4 text-xs">
                        <p className="font-semibold">{r.productName} — <span className="text-[#D4AF37]">{"★".repeat(r.rating)}</span></p>
                        <p className="mt-1 text-[#6B7280]">{r.comment}</p>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === "notifications" && (
                  <div className="space-y-3">
                    <h2 className="text-base font-bold">Notifications</h2>
                    {portal.notifications.map((n) => (
                      <div key={n.id} className="rounded-xl border border-[#E7E2D8] bg-white p-4 text-xs">
                        <p className="font-semibold">{n.title}</p>
                        <p className="mt-1 text-[#6B7280]">{n.message}</p>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === "profile" && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      postAction({ action: "update_profile", ...profileForm }, "Profile updated");
                    }}
                    className="max-w-md space-y-4 rounded-xl border border-[#E7E2D8] bg-white p-5"
                  >
                    <h2 className="text-base font-bold">Profile & Settings</h2>
                    <div>
                      <label className="block text-xs font-medium text-[#6B7280]">Full Name</label>
                      <input value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} className="mt-1 w-full rounded border border-[#E7E2D8] px-3 py-1.5 text-xs" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#6B7280]">Phone</label>
                      <input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="mt-1 w-full rounded border border-[#E7E2D8] px-3 py-1.5 text-xs" />
                    </div>
                    <button type="submit" className="rounded bg-[#111111] px-4 py-2 text-xs font-semibold text-white">Save Profile</button>
                  </form>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
