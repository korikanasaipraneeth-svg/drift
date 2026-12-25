"use client";

import { useState, useEffect, useCallback } from "react";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Sliders,
  Boxes,
  ShoppingCart,
  Users,
  TrendingUp,
  CreditCard,
  Truck,
  RotateCcw,
  Tag,
  Star,
  Globe,
  BarChart3,
  Settings,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Download,
} from "lucide-react";
import AdminShell from "./AdminShell";

const ADMIN_NAV = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "products", label: "Products", icon: Package },
  { id: "categories", label: "Categories", icon: FolderTree },
  { id: "variants", label: "Attributes & Variants", icon: Sliders },
  { id: "inventory", label: "Inventory", icon: Boxes },
  { id: "orders", label: "Orders", icon: ShoppingCart },
  { id: "customers", label: "Customers", icon: Users },
  { id: "sales", label: "Sales", icon: TrendingUp },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "shipping", label: "Shipping", icon: Truck },
  { id: "returns", label: "Returns & Refunds", icon: RotateCcw },
  { id: "coupons", label: "Coupons & Promos", icon: Tag },
  { id: "reviews", label: "Reviews", icon: Star },
  { id: "website", label: "Website Management", icon: Globe },
  { id: "reports", label: "Reports", icon: BarChart3 },
  { id: "settings", label: "Settings & Audit", icon: Settings },
];

export default function AdminDashboardClient({ user }) {
  const [activeModule, setActiveModule] = useState("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("list");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [overview, setOverview] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [variants, setVariants] = useState([]);
  const [attributes, setAttributes] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [stockMovements, setStockMovements] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [returns, setReturns] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [websiteSettings, setWebsiteSettings] = useState({});
  const [auditLogs, setAuditLogs] = useState([]);

  // Forms
  const [newProduct, setNewProduct] = useState({ name: "", sku: "", category: "Sweatshirts", regularPrice: "", salePrice: "", stockQty: "" });
  const [newCategory, setNewCategory] = useState({ name: "", parentId: "", description: "" });
  const [newCoupon, setNewCoupon] = useState({ code: "", type: "percentage", value: "10", minOrder: "50" });
  const [stockAdj, setStockAdj] = useState({ productId: "", delta: "5", reason: "Restock" });

  const showToast = (msg, isError = false) => {
    setToast({ msg, isError });
    setTimeout(() => setToast(null), 3200);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, prodRes, catRes, invRes, ordRes, retRes, cpnRes, webRes, custRes, payRes, shpRes, varRes, attrRes, revRes, audRes] =
        await Promise.all([
          fetch("/api/admin/overview").then((r) => r.json()),
          fetch("/api/admin/products").then((r) => r.json()),
          fetch("/api/admin/categories").then((r) => r.json()),
          fetch("/api/admin/inventory").then((r) => r.json()),
          fetch("/api/admin/orders").then((r) => r.json()),
          fetch("/api/admin/returns").then((r) => r.json()),
          fetch("/api/admin/coupons").then((r) => r.json()),
          fetch("/api/admin/website").then((r) => r.json()),
          fetch("/api/admin/entities?entity=customers").then((r) => r.json()),
          fetch("/api/admin/entities?entity=payments").then((r) => r.json()),
          fetch("/api/admin/entities?entity=shipments").then((r) => r.json()),
          fetch("/api/admin/entities?entity=variants").then((r) => r.json()),
          fetch("/api/admin/entities?entity=attributes").then((r) => r.json()),
          fetch("/api/admin/entities?entity=reviews").then((r) => r.json()),
          fetch("/api/admin/entities?entity=auditLogs").then((r) => r.json()),
        ]);
      setOverview(ovRes);
      setProducts(prodRes.products || []);
      setCategories(catRes.categories || []);
      setWarehouses(invRes.warehouses || []);
      setStockMovements(invRes.stockMovements || []);
      setOrders(ordRes.orders || []);
      setReturns(retRes.returns || []);
      setRefunds(retRes.refunds || []);
      setCoupons(cpnRes.coupons || []);
      setPromotions(cpnRes.promotions || []);
      setWebsiteSettings(webRes.websiteSettings || {});
      setCustomers(custRes.customers || []);
      setPayments(payRes.payments || []);
      setShipments(shpRes.shipments || []);
      setVariants(varRes.variants || []);
      setAttributes(attrRes.attributes || []);
      setReviews(revRes.reviews || []);
      setAuditLogs(audRes.auditLogs || []);
    } catch {
      showToast("Failed to load dashboard data", true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newProduct),
    });
    if (res.ok) {
      setNewProduct({ name: "", sku: "", category: "Sweatshirts", regularPrice: "", salePrice: "", stockQty: "" });
      showToast("Product created");
      loadAll();
    } else {
      const d = await res.json();
      showToast(d.error || "Error creating product", true);
    }
  };

  const handleTogglePublish = async (prod) => {
    const res = await fetch("/api/admin/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: prod.id, published: !prod.published }),
    });
    if (res.ok) {
      showToast(`${prod.name} ${!prod.published ? "published" : "unpublished"}`);
      loadAll();
    }
  };

  const handleDeleteProduct = async (id) => {
    const res = await fetch(`/api/admin/products?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Product deleted");
      loadAll();
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newCategory),
    });
    if (res.ok) {
      setNewCategory({ name: "", parentId: "", description: "" });
      showToast("Category created");
      loadAll();
    }
  };

  const handleAdjustStock = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/admin/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(stockAdj),
    });
    if (res.ok) {
      showToast("Stock adjusted");
      loadAll();
    } else {
      const d = await res.json();
      showToast(d.error || "Stock adjustment failed", true);
    }
  };

  const handleOrderStatus = async (orderId, status) => {
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, status }),
    });
    if (res.ok) {
      showToast(`Order ${orderId} updated to ${status}`);
      loadAll();
    } else {
      const d = await res.json();
      showToast(d.error || "Invalid transition", true);
    }
  };

  const handleReturnAction = async (returnId, action) => {
    const res = await fetch("/api/admin/returns", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ returnId, action }),
    });
    if (res.ok) {
      showToast(`Return ${returnId} ${action}d`);
      loadAll();
    }
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newCoupon),
    });
    if (res.ok) {
      setNewCoupon({ code: "", type: "percentage", value: "10", minOrder: "50" });
      showToast("Coupon created");
      loadAll();
    }
  };

  const handleSaveWebsite = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/admin/website", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(websiteSettings),
    });
    if (res.ok) {
      showToast("Website settings saved");
      loadAll();
    }
  };

  const exportCsv = (rows, filename) => {
    if (!rows.length) return;
    const keys = Object.keys(rows[0]);
    const csv = [keys.join(","), ...rows.map((r) => keys.map((k) => JSON.stringify(r[k] ?? "")).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const q = searchQuery.toLowerCase();
  const filteredProducts = products.filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q));
  const filteredOrders = orders.filter((o) => o.id.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q));

  return (
    <AdminShell
      user={user}
      roleLabel="Super Admin"
      navItems={ADMIN_NAV}
      activeModule={activeModule}
      onSelectModule={setActiveModule}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      {toast && (
        <div className={`fixed bottom-5 right-5 z-50 rounded-lg px-4 py-2.5 text-xs font-medium text-white shadow-lg ${toast.isError ? "bg-[#B42318]" : "bg-[#0F6B50]"}`}>
          {toast.msg}
        </div>
      )}

      {loading && !overview ? (
        <div className="py-12 text-center text-xs text-[#6B7280]">Loading Odoo eCommerce workspace...</div>
      ) : (
        <div className="space-y-6">
          {/* OVERVIEW */}
          {activeModule === "overview" && overview && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {[
                  { label: "Total Revenue", value: `$${overview.kpis.totalRevenue.toLocaleString()}`, accent: "text-[#0F6B50]" },
                  { label: "Total Orders", value: overview.kpis.totalOrders },
                  { label: "Total Customers", value: overview.kpis.totalCustomers },
                  { label: "Total Products", value: overview.kpis.totalProducts },
                  { label: "Avg Order Value", value: `$${overview.kpis.avgOrderValue}` },
                  { label: "Pending Orders", value: overview.kpis.pendingOrders },
                  { label: "Processing Orders", value: overview.kpis.processingOrders },
                  { label: "Delivered Orders", value: overview.kpis.deliveredOrders },
                  { label: "Low Stock Alerts", value: overview.kpis.lowStockCount, accent: "text-[#B42318]" },
                  { label: "Inventory Value", value: `$${overview.kpis.totalInventoryValue.toLocaleString()}` },
                ].map((kpi) => (
                  <div key={kpi.label} className="rounded-xl border border-[#E7E2D8] bg-white p-4">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#6B7280]">{kpi.label}</p>
                    <p className={`mt-1.5 text-xl font-bold ${kpi.accent || "text-[#111111]"}`}>{kpi.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-[#E7E2D8] bg-white p-5">
                  <h3 className="text-sm font-semibold text-[#111111]">Orders by Status</h3>
                  <div className="mt-4 space-y-2.5">
                    {overview.charts.ordersByStatus.map((item) => (
                      <div key={item.label} className="flex items-center gap-3 text-xs">
                        <span className="w-24 text-[#6B7280]">{item.label}</span>
                        <div className="flex-1 h-2 rounded-full bg-[#FAF8F3] overflow-hidden">
                          <div
                            className="h-full bg-[#111111] rounded-full"
                            style={{ width: `${Math.min(100, (item.value / Math.max(1, overview.kpis.totalOrders)) * 100)}%` }}
                          />
                        </div>
                        <span className="w-8 text-right font-semibold">{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-[#E7E2D8] bg-white p-5">
                  <h3 className="text-sm font-semibold text-[#111111]">Low Stock Alerts</h3>
                  <div className="mt-3 divide-y divide-[#E7E2D8]">
                    {overview.lowStockAlerts.length === 0 ? (
                      <p className="text-xs text-[#6B7280]">All products are well stocked.</p>
                    ) : (
                      overview.lowStockAlerts.map((p) => (
                        <div key={p.id} className="flex items-center justify-between py-2 text-xs">
                          <div>
                            <p className="font-medium text-[#111111]">{p.name}</p>
                            <p className="text-[11px] text-[#6B7280]">{p.sku}</p>
                          </div>
                          <span className="rounded-full bg-[#B42318]/10 px-2.5 py-0.5 font-semibold text-[#B42318]">
                            {p.stockQty} left
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#E7E2D8] bg-white p-5">
                <h3 className="text-sm font-semibold text-[#111111]">Recent Orders</h3>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E7E2D8] text-[#6B7280]">
                      <tr>
                        <th className="py-2">Order</th>
                        <th className="py-2">Customer</th>
                        <th className="py-2">Status</th>
                        <th className="py-2">Payment</th>
                        <th className="py-2 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7E2D8]">
                      {overview.recentOrders.map((o) => (
                        <tr key={o.id}>
                          <td className="py-2.5 font-semibold">{o.id}</td>
                          <td className="py-2.5">{o.customerName}</td>
                          <td className="py-2.5 capitalize">{o.status}</td>
                          <td className="py-2.5 capitalize">{o.paymentStatus}</td>
                          <td className="py-2.5 text-right font-semibold">${o.total.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* PRODUCTS */}
          {activeModule === "products" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-bold">Product Catalogue ({filteredProducts.length})</h2>
                <div className="flex items-center gap-2">
                  <button onClick={() => setViewMode("list")} className={`rounded px-2.5 py-1 text-xs font-medium ${viewMode === "list" ? "bg-[#111111] text-white" : "bg-white border border-[#E7E2D8]"}`}>List</button>
                  <button onClick={() => setViewMode("kanban")} className={`rounded px-2.5 py-1 text-xs font-medium ${viewMode === "kanban" ? "bg-[#111111] text-white" : "bg-white border border-[#E7E2D8]"}`}>Kanban</button>
                  <button onClick={() => exportCsv(products, "products.csv")} className="inline-flex items-center gap-1 rounded border border-[#E7E2D8] bg-white px-2.5 py-1 text-xs font-medium">
                    <Download className="h-3.5 w-3.5" /> Export
                  </button>
                </div>
              </div>

              <form onSubmit={handleCreateProduct} className="grid gap-3 rounded-xl border border-[#E7E2D8] bg-white p-4 sm:grid-cols-6">
                <input required placeholder="Product Name" value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} className="rounded border border-[#E7E2D8] px-2.5 py-1.5 text-xs sm:col-span-2" />
                <input required placeholder="SKU (e.g. DRF-105)" value={newProduct.sku} onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })} className="rounded border border-[#E7E2D8] px-2.5 py-1.5 text-xs" />
                <input required type="number" placeholder="Price ($)" value={newProduct.salePrice} onChange={(e) => setNewProduct({ ...newProduct, salePrice: e.target.value, regularPrice: e.target.value })} className="rounded border border-[#E7E2D8] px-2.5 py-1.5 text-xs" />
                <input required type="number" placeholder="Stock" value={newProduct.stockQty} onChange={(e) => setNewProduct({ ...newProduct, stockQty: e.target.value })} className="rounded border border-[#E7E2D8] px-2.5 py-1.5 text-xs" />
                <button type="submit" className="inline-flex items-center justify-center gap-1 rounded bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white hover:bg-black/85">
                  <Plus className="h-3.5 w-3.5" /> Add Product
                </button>
              </form>

              {viewMode === "kanban" ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {filteredProducts.map((p) => (
                    <div key={p.id} className="rounded-xl border border-[#E7E2D8] bg-white p-4 space-y-2">
                      <div className="flex items-start justify-between">
                        <span className="text-[11px] text-[#6B7280]">{p.sku}</span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${p.published ? "bg-[#0F6B50]/10 text-[#0F6B50]" : "bg-[#6B7280]/10 text-[#6B7280]"}`}>
                          {p.published ? "Published" : "Draft"}
                        </span>
                      </div>
                      <h4 className="text-sm font-semibold">{p.name}</h4>
                      <p className="text-xs text-[#6B7280]">{p.category} • Stock: {p.stockQty}</p>
                      <p className="text-sm font-bold">${p.salePrice}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-[#E7E2D8] bg-white overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E7E2D8] bg-[#FAF8F3] text-[#6B7280]">
                      <tr>
                        <th className="p-3">SKU</th>
                        <th className="p-3">Name</th>
                        <th className="p-3">Category</th>
                        <th className="p-3">Price</th>
                        <th className="p-3">Stock</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7E2D8]">
                      {filteredProducts.map((p) => (
                        <tr key={p.id}>
                          <td className="p-3 font-mono text-[11px]">{p.sku}</td>
                          <td className="p-3 font-semibold">{p.name}</td>
                          <td className="p-3">{p.category}</td>
                          <td className="p-3">${p.salePrice}</td>
                          <td className="p-3">{p.stockQty}</td>
                          <td className="p-3">
                            <button onClick={() => handleTogglePublish(p)} className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${p.published ? "bg-[#0F6B50]/10 text-[#0F6B50]" : "bg-[#6B7280]/10 text-[#6B7280]"}`}>
                              {p.published ? "Published" : "Unpublished"}
                            </button>
                          </td>
                          <td className="p-3 text-right">
                            <button onClick={() => handleDeleteProduct(p.id)} className="text-[#B42318] hover:underline" aria-label="Delete product">
                              <Trash2 className="h-3.5 w-3.5 inline" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* CATEGORIES */}
          {activeModule === "categories" && (
            <div className="space-y-4">
              <h2 className="text-base font-bold">Categories ({categories.length})</h2>
              <form onSubmit={handleCreateCategory} className="grid gap-3 rounded-xl border border-[#E7E2D8] bg-white p-4 sm:grid-cols-4">
                <input required placeholder="Category Name" value={newCategory.name} onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })} className="rounded border border-[#E7E2D8] px-2.5 py-1.5 text-xs" />
                <select value={newCategory.parentId} onChange={(e) => setNewCategory({ ...newCategory, parentId: e.target.value })} className="rounded border border-[#E7E2D8] px-2.5 py-1.5 text-xs">
                  <option value="">No Parent (Root)</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <input placeholder="Description" value={newCategory.description} onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })} className="rounded border border-[#E7E2D8] px-2.5 py-1.5 text-xs" />
                <button type="submit" className="rounded bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white">Add Category</button>
              </form>
              <div className="rounded-xl border border-[#E7E2D8] bg-white overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E7E2D8] bg-[#FAF8F3] text-[#6B7280]">
                    <tr><th className="p-3">Name</th><th className="p-3">Slug</th><th className="p-3">Parent</th><th className="p-3">Status</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E2D8]">
                    {categories.map((c) => (
                      <tr key={c.id}>
                        <td className="p-3 font-semibold">{c.name}</td>
                        <td className="p-3 font-mono text-[11px]">{c.slug}</td>
                        <td className="p-3">{categories.find((p) => p.id === c.parentId)?.name || "—"}</td>
                        <td className="p-3 capitalize">{c.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VARIANTS & ATTRIBUTES */}
          {activeModule === "variants" && (
            <div className="space-y-4">
              <h2 className="text-base font-bold">Attributes & Product Variants</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {attributes.map((a) => (
                  <div key={a.id} className="rounded-xl border border-[#E7E2D8] bg-white p-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">{a.name}</h4>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {a.values.map((v) => (
                        <span key={v} className="rounded bg-[#FAF8F3] border border-[#E7E2D8] px-2 py-0.5 text-xs">{v}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-[#E7E2D8] bg-white overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E7E2D8] bg-[#FAF8F3] text-[#6B7280]">
                    <tr><th className="p-3">Variant SKU</th><th className="p-3">Size</th><th className="p-3">Colour</th><th className="p-3">Material</th><th className="p-3">Price</th><th className="p-3">Stock</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E2D8]">
                    {variants.map((v) => (
                      <tr key={v.id}>
                        <td className="p-3 font-mono text-[11px]">{v.sku}</td>
                        <td className="p-3">{v.size}</td>
                        <td className="p-3">{v.colour}</td>
                        <td className="p-3">{v.material}</td>
                        <td className="p-3">${v.price}</td>
                        <td className="p-3">{v.stockQty}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* INVENTORY */}
          {activeModule === "inventory" && (
            <div className="space-y-4">
              <h2 className="text-base font-bold">Inventory & Stock Movements</h2>
              <form onSubmit={handleAdjustStock} className="grid gap-3 rounded-xl border border-[#E7E2D8] bg-white p-4 sm:grid-cols-4">
                <select required value={stockAdj.productId} onChange={(e) => setStockAdj({ ...stockAdj, productId: e.target.value })} className="rounded border border-[#E7E2D8] px-2.5 py-1.5 text-xs">
                  <option value="">Select Product...</option>
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.stockQty})</option>)}
                </select>
                <input required type="number" placeholder="Delta (+10 or -5)" value={stockAdj.delta} onChange={(e) => setStockAdj({ ...stockAdj, delta: e.target.value })} className="rounded border border-[#E7E2D8] px-2.5 py-1.5 text-xs" />
                <input placeholder="Reason" value={stockAdj.reason} onChange={(e) => setStockAdj({ ...stockAdj, reason: e.target.value })} className="rounded border border-[#E7E2D8] px-2.5 py-1.5 text-xs" />
                <button type="submit" className="rounded bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white">Adjust Stock</button>
              </form>
              <div className="grid gap-3 sm:grid-cols-2">
                {warehouses.map((w) => (
                  <div key={w.id} className="rounded-xl border border-[#E7E2D8] bg-white p-4">
                    <p className="text-xs font-bold">{w.name} ({w.code})</p>
                    <p className="text-xs text-[#6B7280]">{w.location} • Capacity: {w.capacity}</p>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-[#E7E2D8] bg-white overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E7E2D8] bg-[#FAF8F3] text-[#6B7280]">
                    <tr><th className="p-3">Movement</th><th className="p-3">Product</th><th className="p-3">Type</th><th className="p-3">Qty</th><th className="p-3">Reference</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E2D8]">
                    {stockMovements.map((m) => (
                      <tr key={m.id}>
                        <td className="p-3 font-mono text-[11px]">{m.id}</td>
                        <td className="p-3 font-medium">{m.productName}</td>
                        <td className="p-3 uppercase">{m.type}</td>
                        <td className="p-3">{m.qty}</td>
                        <td className="p-3">{m.reference}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ORDERS */}
          {activeModule === "orders" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Orders ({filteredOrders.length})</h2>
                <button onClick={() => exportCsv(orders, "orders.csv")} className="inline-flex items-center gap-1 rounded border border-[#E7E2D8] bg-white px-2.5 py-1 text-xs font-medium">
                  <Download className="h-3.5 w-3.5" /> Export
                </button>
              </div>
              <div className="rounded-xl border border-[#E7E2D8] bg-white overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E7E2D8] bg-[#FAF8F3] text-[#6B7280]">
                    <tr><th className="p-3">Order #</th><th className="p-3">Customer</th><th className="p-3">Payment</th><th className="p-3">Total</th><th className="p-3">Status</th><th className="p-3">Transition</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E2D8]">
                    {filteredOrders.map((o) => (
                      <tr key={o.id}>
                        <td className="p-3 font-semibold">{o.id}</td>
                        <td className="p-3">{o.customerName}</td>
                        <td className="p-3 capitalize">{o.paymentStatus}</td>
                        <td className="p-3 font-semibold">${o.total.toFixed(2)}</td>
                        <td className="p-3 capitalize">{o.status}</td>
                        <td className="p-3">
                          <select
                            value={o.status}
                            onChange={(e) => handleOrderStatus(o.id, e.target.value)}
                            className="rounded border border-[#E7E2D8] bg-[#FAF8F3] px-2 py-1 text-xs"
                          >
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
            </div>
          )}

          {/* CUSTOMERS */}
          {activeModule === "customers" && (
            <div className="space-y-4">
              <h2 className="text-base font-bold">Customers ({customers.length})</h2>
              <div className="rounded-xl border border-[#E7E2D8] bg-white overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E7E2D8] bg-[#FAF8F3] text-[#6B7280]">
                    <tr><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Orders</th><th className="p-3">Total Spent</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E2D8]">
                    {customers.map((c) => (
                      <tr key={c.id}>
                        <td className="p-3 font-semibold">{c.name}</td>
                        <td className="p-3">{c.email}</td>
                        <td className="p-3">{c.ordersCount}</td>
                        <td className="p-3 font-semibold">${c.totalSpent.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SALES & REPORTS */}
          {(activeModule === "sales" || activeModule === "reports") && overview && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">{activeModule === "sales" ? "Sales Performance" : "Reports & Analytics"}</h2>
                <button onClick={() => exportCsv(orders, "sales-report.csv")} className="inline-flex items-center gap-1 rounded bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white">
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </button>
              </div>
              <div className="rounded-xl border border-[#E7E2D8] bg-white p-5">
                <h3 className="text-sm font-semibold">Sales by Category</h3>
                <div className="mt-4 space-y-2.5">
                  {overview.charts.salesByCategory.map((c) => (
                    <div key={c.label} className="flex items-center justify-between text-xs border-b border-[#E7E2D8] pb-2">
                      <span className="font-medium">{c.label}</span>
                      <span className="font-bold text-[#0F6B50]">${c.value.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* PAYMENTS */}
          {activeModule === "payments" && (
            <div className="space-y-4">
              <h2 className="text-base font-bold">Payment Transactions ({payments.length})</h2>
              <div className="rounded-xl border border-[#E7E2D8] bg-white overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E7E2D8] bg-[#FAF8F3] text-[#6B7280]">
                    <tr><th className="p-3">ID</th><th className="p-3">Order</th><th className="p-3">Provider</th><th className="p-3">Method</th><th className="p-3">Amount</th><th className="p-3">Status</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E2D8]">
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="p-3 font-mono text-[11px]">{p.id}</td>
                        <td className="p-3 font-semibold">{p.orderId}</td>
                        <td className="p-3">{p.provider}</td>
                        <td className="p-3">{p.method}</td>
                        <td className="p-3 font-semibold">${p.amount.toFixed(2)}</td>
                        <td className="p-3 capitalize">{p.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SHIPPING */}
          {activeModule === "shipping" && (
            <div className="space-y-4">
              <h2 className="text-base font-bold">Shipments & Delivery ({shipments.length})</h2>
              <div className="rounded-xl border border-[#E7E2D8] bg-white overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E7E2D8] bg-[#FAF8F3] text-[#6B7280]">
                    <tr><th className="p-3">Shipment</th><th className="p-3">Order</th><th className="p-3">Carrier</th><th className="p-3">Tracking</th><th className="p-3">Status</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E2D8]">
                    {shipments.map((s) => (
                      <tr key={s.id}>
                        <td className="p-3 font-mono text-[11px]">{s.id}</td>
                        <td className="p-3 font-semibold">{s.orderId}</td>
                        <td className="p-3">{s.carrier}</td>
                        <td className="p-3 font-mono text-[11px]">{s.trackingNumber}</td>
                        <td className="p-3 capitalize">{s.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* RETURNS & REFUNDS */}
          {activeModule === "returns" && (
            <div className="space-y-4">
              <h2 className="text-base font-bold">Returns ({returns.length}) & Refunds ({refunds.length})</h2>
              <div className="rounded-xl border border-[#E7E2D8] bg-white overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E7E2D8] bg-[#FAF8F3] text-[#6B7280]">
                    <tr><th className="p-3">Return #</th><th className="p-3">Order</th><th className="p-3">Product</th><th className="p-3">Reason</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E2D8]">
                    {returns.map((r) => (
                      <tr key={r.id}>
                        <td className="p-3 font-semibold">{r.id}</td>
                        <td className="p-3">{r.orderId}</td>
                        <td className="p-3">{r.productName}</td>
                        <td className="p-3">{r.reason}</td>
                        <td className="p-3 capitalize">{r.status}</td>
                        <td className="p-3 text-right space-x-2">
                          <button onClick={() => handleReturnAction(r.id, "approve")} className="text-[#0F6B50] hover:underline"><CheckCircle2 className="h-4 w-4 inline" /></button>
                          <button onClick={() => handleReturnAction(r.id, "reject")} className="text-[#B42318] hover:underline"><XCircle className="h-4 w-4 inline" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* COUPONS & PROMOTIONS */}
          {activeModule === "coupons" && (
            <div className="space-y-4">
              <h2 className="text-base font-bold">Coupons & Promotions</h2>
              <form onSubmit={handleCreateCoupon} className="grid gap-3 rounded-xl border border-[#E7E2D8] bg-white p-4 sm:grid-cols-5">
                <input required placeholder="Code (e.g. VIP20)" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })} className="rounded border border-[#E7E2D8] px-2.5 py-1.5 text-xs" />
                <select value={newCoupon.type} onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value })} className="rounded border border-[#E7E2D8] px-2.5 py-1.5 text-xs">
                  <option value="percentage">Percentage</option>
                  <option value="fixed">Fixed ($)</option>
                </select>
                <input required type="number" placeholder="Value" value={newCoupon.value} onChange={(e) => setNewCoupon({ ...newCoupon, value: e.target.value })} className="rounded border border-[#E7E2D8] px-2.5 py-1.5 text-xs" />
                <input type="number" placeholder="Min Order ($)" value={newCoupon.minOrder} onChange={(e) => setNewCoupon({ ...newCoupon, minOrder: e.target.value })} className="rounded border border-[#E7E2D8] px-2.5 py-1.5 text-xs" />
                <button type="submit" className="rounded bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white">Create Coupon</button>
              </form>
              <div className="rounded-xl border border-[#E7E2D8] bg-white overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E7E2D8] bg-[#FAF8F3] text-[#6B7280]">
                    <tr><th className="p-3">Code</th><th className="p-3">Type</th><th className="p-3">Value</th><th className="p-3">Used</th><th className="p-3">Expires</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E2D8]">
                    {coupons.map((c) => (
                      <tr key={c.id}>
                        <td className="p-3 font-mono font-bold">{c.code}</td>
                        <td className="p-3 capitalize">{c.type}</td>
                        <td className="p-3">{c.type === "percentage" ? `${c.value}%` : `$${c.value}`}</td>
                        <td className="p-3">{c.usedCount}/{c.usageLimit}</td>
                        <td className="p-3">{c.expiresAt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {promotions.length > 0 && (
                <div className="rounded-xl border border-[#E7E2D8] bg-white p-4">
                  <h3 className="text-xs font-bold uppercase text-[#6B7280]">Active Campaigns</h3>
                  {promotions.map((pr) => (
                    <p key={pr.id} className="mt-2 text-xs font-medium">{pr.name} — {pr.discountValue}% off {pr.targetCategory}</p>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* REVIEWS */}
          {activeModule === "reviews" && (
            <div className="space-y-4">
              <h2 className="text-base font-bold">Product Reviews ({reviews.length})</h2>
              <div className="space-y-3">
                {reviews.map((r) => (
                  <div key={r.id} className="rounded-xl border border-[#E7E2D8] bg-white p-4 text-xs">
                    <div className="flex justify-between font-semibold">
                      <span>{r.productName}</span>
                      <span className="text-[#D4AF37]">{"★".repeat(r.rating)}</span>
                    </div>
                    <p className="mt-1 text-[#6B7280]">{r.comment}</p>
                    <p className="mt-1 text-[11px] text-[#6B7280]">By {r.customerName}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* WEBSITE MANAGEMENT */}
          {activeModule === "website" && (
            <form onSubmit={handleSaveWebsite} className="max-w-xl space-y-4 rounded-xl border border-[#E7E2D8] bg-white p-5">
              <h2 className="text-base font-bold">Website eCommerce Configuration</h2>
              <div>
                <label className="block text-xs font-medium text-[#6B7280]">Store Name</label>
                <input value={websiteSettings.storeName || ""} onChange={(e) => setWebsiteSettings({ ...websiteSettings, storeName: e.target.value })} className="mt-1 w-full rounded border border-[#E7E2D8] px-3 py-1.5 text-xs" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6B7280]">Banner Title</label>
                <input value={websiteSettings.bannerTitle || ""} onChange={(e) => setWebsiteSettings({ ...websiteSettings, bannerTitle: e.target.value })} className="mt-1 w-full rounded border border-[#E7E2D8] px-3 py-1.5 text-xs" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6B7280]">SEO Title</label>
                <input value={websiteSettings.seoTitle || ""} onChange={(e) => setWebsiteSettings({ ...websiteSettings, seoTitle: e.target.value })} className="mt-1 w-full rounded border border-[#E7E2D8] px-3 py-1.5 text-xs" />
              </div>
              <button type="submit" className="rounded bg-[#111111] px-4 py-2 text-xs font-semibold text-white">Save Configuration</button>
            </form>
          )}

          {/* SETTINGS & AUDIT */}
          {activeModule === "settings" && (
            <div className="space-y-4">
              <h2 className="text-base font-bold">Audit Logs ({auditLogs.length})</h2>
              <div className="rounded-xl border border-[#E7E2D8] bg-white overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E7E2D8] bg-[#FAF8F3] text-[#6B7280]">
                    <tr><th className="p-3">Time</th><th className="p-3">Role</th><th className="p-3">Action</th><th className="p-3">Details</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E2D8]">
                    {auditLogs.slice(0, 20).map((a) => (
                      <tr key={a.id}>
                        <td className="p-3 text-[11px] text-[#6B7280]">{new Date(a.createdAt).toLocaleString()}</td>
                        <td className="p-3 capitalize">{a.actorRole}</td>
                        <td className="p-3 font-mono text-[11px]">{a.action}</td>
                        <td className="p-3">{a.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </AdminShell>
  );
}
