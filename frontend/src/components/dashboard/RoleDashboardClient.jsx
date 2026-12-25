"use client";

import { useState, useEffect, useCallback } from "react";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Boxes,
  ShoppingCart,
  Users,
  CreditCard,
  Truck,
  RotateCcw,
  Tag,
  BarChart3,
  Star,
} from "lucide-react";
import AdminShell from "./AdminShell";

const ROLE_NAVS = {
  store_admin: [
    { id: "overview", label: "Store Overview", icon: LayoutDashboard },
    { id: "products", label: "Products", icon: Package },
    { id: "orders", label: "Orders", icon: ShoppingCart },
    { id: "inventory", label: "Inventory", icon: Boxes },
    { id: "customers", label: "Customers", icon: Users },
    { id: "payments", label: "Payments", icon: CreditCard },
  ],
  product_manager: [
    { id: "overview", label: "Product Overview", icon: LayoutDashboard },
    { id: "products", label: "Product Catalogue", icon: Package },
    { id: "categories", label: "Categories", icon: FolderTree },
    { id: "reviews", label: "Reviews", icon: Star },
  ],
  inventory_manager: [
    { id: "overview", label: "Stock Overview", icon: LayoutDashboard },
    { id: "inventory", label: "Stock & Adjustments", icon: Boxes },
  ],
  sales_manager: [
    { id: "overview", label: "Sales Overview", icon: LayoutDashboard },
    { id: "orders", label: "Sales Orders", icon: ShoppingCart },
    { id: "customers", label: "Customers", icon: Users },
  ],
  order_manager: [
    { id: "overview", label: "Fulfillment Overview", icon: LayoutDashboard },
    { id: "orders", label: "Order Processing", icon: ShoppingCart },
    { id: "shipping", label: "Shipments", icon: Truck },
    { id: "returns", label: "Returns", icon: RotateCcw },
  ],
  customer_support: [
    { id: "overview", label: "Support Queue", icon: LayoutDashboard },
    { id: "orders", label: "Order Lookup", icon: ShoppingCart },
    { id: "customers", label: "Customer Lookup", icon: Users },
    { id: "returns", label: "Return Requests", icon: RotateCcw },
  ],
  marketing_manager: [
    { id: "overview", label: "Campaign Overview", icon: LayoutDashboard },
    { id: "coupons", label: "Coupons & Promos", icon: Tag },
    { id: "products", label: "Featured Products", icon: Package },
  ],
  accountant: [
    { id: "overview", label: "Financial Overview", icon: LayoutDashboard },
    { id: "payments", label: "Payments", icon: CreditCard },
    { id: "returns", label: "Refunds", icon: RotateCcw },
    { id: "orders", label: "Invoices & Orders", icon: BarChart3 },
  ],
};

export default function RoleDashboardClient({ user, role, roleLabel }) {
  const navItems = ROLE_NAVS[role] || ROLE_NAVS.store_admin;
  const [activeModule, setActiveModule] = useState(navItems[0].id);
  const [searchQuery, setSearchQuery] = useState("");
  const [data, setData] = useState({ products: [], orders: [], customers: [], payments: [], shipments: [], returns: [], coupons: [], categories: [], reviews: [] });
  const [toast, setToast] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const loadRoleData = useCallback(async () => {
    const safeFetch = async (url) => {
      try {
        const res = await fetch(url);
        return res.ok ? await res.json() : {};
      } catch {
        return {};
      }
    };
    const [p, o, c, pay, shp, ret, cpn, cat, rev] = await Promise.all([
      safeFetch("/api/admin/products"),
      safeFetch("/api/admin/orders"),
      safeFetch("/api/admin/entities?entity=customers"),
      safeFetch("/api/admin/entities?entity=payments"),
      safeFetch("/api/admin/entities?entity=shipments"),
      safeFetch("/api/admin/returns"),
      safeFetch("/api/admin/coupons"),
      safeFetch("/api/admin/categories"),
      safeFetch("/api/admin/entities?entity=reviews"),
    ]);
    setData({
      products: p.products || [],
      orders: o.orders || [],
      customers: c.customers || [],
      payments: pay.payments || [],
      shipments: shp.shipments || [],
      returns: ret.returns || [],
      coupons: cpn.coupons || [],
      categories: cat.categories || [],
      reviews: rev.reviews || [],
    });
  }, []);

  useEffect(() => {
    loadRoleData();
  }, [loadRoleData]);

  const handleOrderStatus = async (orderId, status) => {
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, status }),
    });
    if (res.ok) {
      showToast(`Order ${orderId} -> ${status}`);
      loadRoleData();
    }
  };

  return (
    <AdminShell
      user={user}
      roleLabel={roleLabel}
      navItems={navItems}
      activeModule={activeModule}
      onSelectModule={setActiveModule}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#0F6B50] px-4 py-2 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      <div className="space-y-6">
        {activeModule === "overview" && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-[#E7E2D8] bg-white p-4">
              <p className="text-[11px] uppercase text-[#6B7280]">Role Workspace</p>
              <p className="mt-1 text-lg font-bold">{roleLabel}</p>
            </div>
            <div className="rounded-xl border border-[#E7E2D8] bg-white p-4">
              <p className="text-[11px] uppercase text-[#6B7280]">Products</p>
              <p className="mt-1 text-lg font-bold">{data.products.length}</p>
            </div>
            <div className="rounded-xl border border-[#E7E2D8] bg-white p-4">
              <p className="text-[11px] uppercase text-[#6B7280]">Orders</p>
              <p className="mt-1 text-lg font-bold">{data.orders.length}</p>
            </div>
            <div className="rounded-xl border border-[#E7E2D8] bg-white p-4">
              <p className="text-[11px] uppercase text-[#6B7280]">Open Returns</p>
              <p className="mt-1 text-lg font-bold">{data.returns.filter((r) => r.status === "requested").length}</p>
            </div>
          </div>
        )}

        {activeModule === "products" && (
          <div className="rounded-xl border border-[#E7E2D8] bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E7E2D8] bg-[#FAF8F3] text-[#6B7280]">
                <tr><th className="p-3">SKU</th><th className="p-3">Name</th><th className="p-3">Price</th><th className="p-3">Stock</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E7E2D8]">
                {data.products.map((p) => (
                  <tr key={p.id}><td className="p-3 font-mono">{p.sku}</td><td className="p-3 font-semibold">{p.name}</td><td className="p-3">${p.salePrice}</td><td className="p-3">{p.stockQty}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeModule === "orders" && (
          <div className="rounded-xl border border-[#E7E2D8] bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E7E2D8] bg-[#FAF8F3] text-[#6B7280]">
                <tr><th className="p-3">Order #</th><th className="p-3">Customer</th><th className="p-3">Total</th><th className="p-3">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E7E2D8]">
                {data.orders.map((o) => (
                  <tr key={o.id}>
                    <td className="p-3 font-semibold">{o.id}</td>
                    <td className="p-3">{o.customerName}</td>
                    <td className="p-3">${o.total.toFixed(2)}</td>
                    <td className="p-3">
                      <select value={o.status} onChange={(e) => handleOrderStatus(o.id, e.target.value)} className="rounded border border-[#E7E2D8] px-2 py-1 text-xs">
                        {["pending", "confirmed", "processing", "packed", "shipped", "delivered", "cancelled"].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeModule === "inventory" && (
          <div className="rounded-xl border border-[#E7E2D8] bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E7E2D8] bg-[#FAF8F3] text-[#6B7280]">
                <tr><th className="p-3">SKU</th><th className="p-3">Product</th><th className="p-3">Available</th><th className="p-3">Reserved</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E7E2D8]">
                {data.products.map((p) => (
                  <tr key={p.id}><td className="p-3 font-mono">{p.sku}</td><td className="p-3 font-semibold">{p.name}</td><td className="p-3">{p.stockQty}</td><td className="p-3">{p.reservedQty || 0}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeModule === "customers" && (
          <div className="rounded-xl border border-[#E7E2D8] bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E7E2D8] bg-[#FAF8F3] text-[#6B7280]">
                <tr><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Orders</th><th className="p-3">Total Spent</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E7E2D8]">
                {data.customers.map((c) => (
                  <tr key={c.id}><td className="p-3 font-semibold">{c.name}</td><td className="p-3">{c.email}</td><td className="p-3">{c.ordersCount}</td><td className="p-3">${c.totalSpent}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeModule === "payments" && (
          <div className="rounded-xl border border-[#E7E2D8] bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E7E2D8] bg-[#FAF8F3] text-[#6B7280]">
                <tr><th className="p-3">Payment ID</th><th className="p-3">Order</th><th className="p-3">Provider</th><th className="p-3">Amount</th><th className="p-3">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E7E2D8]">
                {data.payments.map((p) => (
                  <tr key={p.id}><td className="p-3 font-mono">{p.id}</td><td className="p-3">{p.orderId}</td><td className="p-3">{p.provider}</td><td className="p-3">${p.amount}</td><td className="p-3 capitalize">{p.status}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeModule === "shipping" && (
          <div className="rounded-xl border border-[#E7E2D8] bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E7E2D8] bg-[#FAF8F3] text-[#6B7280]">
                <tr><th className="p-3">Shipment</th><th className="p-3">Order</th><th className="p-3">Carrier</th><th className="p-3">Tracking</th><th className="p-3">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E7E2D8]">
                {data.shipments.map((s) => (
                  <tr key={s.id}><td className="p-3 font-mono">{s.id}</td><td className="p-3">{s.orderId}</td><td className="p-3">{s.carrier}</td><td className="p-3 font-mono">{s.trackingNumber}</td><td className="p-3 capitalize">{s.status}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeModule === "returns" && (
          <div className="rounded-xl border border-[#E7E2D8] bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E7E2D8] bg-[#FAF8F3] text-[#6B7280]">
                <tr><th className="p-3">Return #</th><th className="p-3">Order</th><th className="p-3">Product</th><th className="p-3">Reason</th><th className="p-3">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E7E2D8]">
                {data.returns.map((r) => (
                  <tr key={r.id}><td className="p-3 font-semibold">{r.id}</td><td className="p-3">{r.orderId}</td><td className="p-3">{r.productName}</td><td className="p-3">{r.reason}</td><td className="p-3 capitalize">{r.status}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeModule === "coupons" && (
          <div className="rounded-xl border border-[#E7E2D8] bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E7E2D8] bg-[#FAF8F3] text-[#6B7280]">
                <tr><th className="p-3">Code</th><th className="p-3">Type</th><th className="p-3">Value</th><th className="p-3">Used</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E7E2D8]">
                {data.coupons.map((c) => (
                  <tr key={c.id}><td className="p-3 font-mono font-bold">{c.code}</td><td className="p-3 capitalize">{c.type}</td><td className="p-3">{c.value}</td><td className="p-3">{c.usedCount}/{c.usageLimit}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeModule === "categories" && (
          <div className="rounded-xl border border-[#E7E2D8] bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E7E2D8] bg-[#FAF8F3] text-[#6B7280]">
                <tr><th className="p-3">Name</th><th className="p-3">Slug</th><th className="p-3">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E7E2D8]">
                {data.categories.map((c) => (
                  <tr key={c.id}><td className="p-3 font-semibold">{c.name}</td><td className="p-3 font-mono">{c.slug}</td><td className="p-3 capitalize">{c.status}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeModule === "reviews" && (
          <div className="space-y-3">
            {data.reviews.map((r) => (
              <div key={r.id} className="rounded-xl border border-[#E7E2D8] bg-white p-4 text-xs">
                <p className="font-semibold">{r.productName} — {"★".repeat(r.rating)}</p>
                <p className="mt-1 text-[#6B7280]">{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
