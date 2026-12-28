"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { UserCheck, Shield, MapPin, Wallet, Globe, CheckCircle2 } from "lucide-react";
import CustomerAccountLayout from "@/components/account/CustomerAccountLayout";
import { useStorefront } from "@/context/StorefrontContext";

export default function MyProfilePage() {
  const { user, refreshAuth } = useStorefront();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [stores, setStores] = useState([]);
  const [profileMeta, setProfileMeta] = useState({
    tier: "standard",
    loyaltyPoints: 0,
    createdAt: null,
    stats: { totalOrders: 0, savedAddresses: 0, wishlistCount: 0 },
  });

  const [form, setForm] = useState({
    name: "",
    phone: "",
    dateOfBirth: "",
    gender: "",
    companyName: "",
    taxId: "",
    preferredCurrency: "USD",
    preferredLanguage: "en",
    marketingOptIn: false,
  });

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/my/profile", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const p = data.profile || {};
        setForm({
          name: p.name || "",
          phone: p.phone || "",
          dateOfBirth: p.dateOfBirth || "",
          gender: p.gender || "",
          companyName: p.companyName || "",
          taxId: p.taxId || "",
          preferredCurrency: p.preferredCurrency || "USD",
          preferredLanguage: p.preferredLanguage || "en",
          marketingOptIn: Boolean(p.marketingOptIn),
        });
        setProfileMeta({
          tier: p.tier || "standard",
          loyaltyPoints: p.loyaltyPoints ?? 0,
          createdAt: p.createdAt || null,
          stats: p.stats || { totalOrders: 0, savedAddresses: 0, wishlistCount: 0 },
        });
        setStores(data.stores || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) loadProfile();
  }, [user, loadProfile]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaved(false);
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/my/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update profile");
      }
      await refreshAuth();
      setSaved(true);
    } catch (err) {
      setError(err.message || "Unable to save profile");
    } finally {
      setSaving(false);
    }
  };

  const initials = (form.name || user?.name || "DR")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <CustomerAccountLayout title="Personal Information">
      {loading ? (
        <div className="space-y-4">
          <div className="h-28 animate-pulse rounded-3xl border border-black/10 bg-white/70" />
          <div className="h-80 animate-pulse rounded-3xl border border-black/10 bg-white/70" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {/* Identity Summary Card */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-black/10 bg-white p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-ink font-serif text-lg font-semibold text-white">
                  {initials}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-serif text-xl font-semibold text-ink">{form.name || user?.name}</h2>
                    <span className="rounded-full bg-black/5 px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider text-ink/70">
                      {profileMeta.tier}
                    </span>
                  </div>
                  <p className="text-xs text-ink/60">{user?.email}</p>
                  {profileMeta.createdAt && (
                    <p className="mt-0.5 text-[11px] text-ink/45">
                      Member since {new Date(profileMeta.createdAt).toLocaleDateString(undefined, { month: "short", year: "numeric" })}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex gap-5 text-center text-xs">
                <div>
                  <p className="font-serif text-lg font-semibold text-ink">{profileMeta.stats.totalOrders}</p>
                  <p className="text-ink/50">Orders</p>
                </div>
                <div>
                  <p className="font-serif text-lg font-semibold text-ink">{profileMeta.loyaltyPoints}</p>
                  <p className="text-ink/50">Points</p>
                </div>
                <div>
                  <p className="font-serif text-lg font-semibold text-ink">{profileMeta.stats.savedAddresses}</p>
                  <p className="text-ink/50">Addresses</p>
                </div>
              </div>
            </div>

            {/* Personal Details Form */}
            <form onSubmit={handleSave} className="space-y-6 rounded-3xl border border-black/10 bg-white p-6">
              <div>
                <h3 className="font-serif text-lg font-semibold text-ink">Identity & Contact</h3>
                <p className="text-xs text-ink/50">Manage your personal details used for orders, invoices, and deliveries.</p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink/60">Full Name</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl border border-black/15 px-4 py-2.5 text-sm outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="mb-1 flex items-center justify-between text-xs font-medium text-ink/60">
                    <span>Email Address</span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700">
                      <UserCheck size={12} /> Verified
                    </span>
                  </label>
                  <input
                    disabled
                    value={user?.email || ""}
                    className="w-full rounded-xl border border-black/10 bg-black/5 px-4 py-2.5 text-sm text-ink/60"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink/60">Phone Number</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+1 (555) 000-0000"
                    className="w-full rounded-xl border border-black/15 px-4 py-2.5 text-sm outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink/60">Date of Birth</label>
                  <input
                    type="date"
                    value={form.dateOfBirth}
                    onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                    className="w-full rounded-xl border border-black/15 px-4 py-2.5 text-sm outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink/60">Gender / Style Preference</label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                    className="w-full rounded-xl border border-black/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-ink"
                  >
                    <option value="">Prefer not to say</option>
                    <option value="womenswear">Womenswear</option>
                    <option value="menswear">Menswear</option>
                    <option value="unisex">Unisex / All</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink/60">Company / Studio (Optional)</label>
                  <input
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    placeholder="For business invoices"
                    className="w-full rounded-xl border border-black/15 px-4 py-2.5 text-sm outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink/60">Tax ID / GSTIN (Optional)</label>
                  <input
                    value={form.taxId}
                    onChange={(e) => setForm({ ...form, taxId: e.target.value })}
                    placeholder="e.g. 27AABCU9603R1ZM"
                    className="w-full rounded-xl border border-black/15 px-4 py-2.5 text-sm outline-none focus:border-ink"
                  />
                </div>
              </div>

              <div className="border-t border-black/10 pt-5">
                <h3 className="font-serif text-lg font-semibold text-ink">Regional & Communication Preferences</h3>
                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink/60">Preferred Currency</label>
                    <select
                      value={form.preferredCurrency}
                      onChange={(e) => setForm({ ...form, preferredCurrency: e.target.value })}
                      className="w-full rounded-xl border border-black/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-ink"
                    >
                      <option value="USD">USD ($)</option>
                      <option value="INR">INR (₹)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="GBP">GBP (£)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink/60">Preferred Language</label>
                    <select
                      value={form.preferredLanguage}
                      onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })}
                      className="w-full rounded-xl border border-black/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-ink"
                    >
                      <option value="en">English</option>
                      <option value="fr">Français</option>
                      <option value="hi">हिन्दी</option>
                    </select>
                  </div>
                </div>
                <label className="mt-4 flex items-center gap-2.5 text-xs text-ink/75">
                  <input
                    type="checkbox"
                    checked={form.marketingOptIn}
                    onChange={(e) => setForm({ ...form, marketingOptIn: e.target.checked })}
                    className="h-4 w-4 rounded border-black/20"
                  />
                  Receive private collection previews, editorial lookbooks, and member-only offers.
                </label>
              </div>

              {error && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">{error}</p>
              )}
              {saved && (
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <CheckCircle2 size={14} /> Profile updated and synced successfully.
                </p>
              )}

              <div>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-ink px-6 py-3 text-xs font-medium text-white transition hover:bg-ink/90 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>

          {/* Right Sidebar: Shared Stores & Quick Links */}
          <div className="space-y-6">
            <div className="rounded-3xl border border-black/10 bg-white p-6">
              <div className="flex items-center gap-2">
                <Globe size={16} className="text-ink/70" />
                <h3 className="font-serif text-lg font-semibold text-ink">Shared Storefront Access</h3>
              </div>
              <p className="mt-1 text-xs text-ink/55">Your DRIFT identity works seamlessly across these storefronts:</p>
              <div className="mt-4 space-y-2.5">
                {stores.map((s) => (
                  <div key={s.code} className="flex items-center justify-between rounded-2xl border border-black/5 bg-black/[0.02] px-3.5 py-2.5 text-xs">
                    <span className="font-medium text-ink">{s.name}</span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-ink/60">{s.currency}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-black/10 bg-white p-6">
              <h3 className="font-serif text-lg font-semibold text-ink">Account Shortcuts</h3>
              <div className="mt-3 space-y-2 text-xs">
                <Link href="/my/security" className="flex items-center gap-2.5 rounded-2xl px-3 py-2.5 hover:bg-black/5">
                  <Shield size={15} className="text-ink/60" />
                  <span>Password & Active Sessions</span>
                </Link>
                <Link href="/my/addresses" className="flex items-center gap-2.5 rounded-2xl px-3 py-2.5 hover:bg-black/5">
                  <MapPin size={15} className="text-ink/60" />
                  <span>Manage Shipping & Billing Addresses</span>
                </Link>
                <Link href="/my/ewallet" className="flex items-center gap-2.5 rounded-2xl px-3 py-2.5 hover:bg-black/5">
                  <Wallet size={15} className="text-ink/60" />
                  <span>eWallet & Loyalty Points</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </CustomerAccountLayout>
  );
}
