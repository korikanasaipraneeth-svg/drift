"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Menu,
  X,
  Search,
  Bell,
  LogOut,
  ChevronRight,
  Store,
} from "lucide-react";

export default function AdminShell({
  user,
  roleLabel,
  navItems,
  activeModule,
  onSelectModule,
  searchQuery,
  onSearchChange,
  children,
}) {
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/sign-in");
  };

  const activeNav = navItems.find((n) => n.id === activeModule) || navItems[0];

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#111111] flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col bg-[#111111] text-white transition-all duration-200 lg:static ${
          collapsed ? "w-16" : "w-64"
        } ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        <div className="flex h-14 items-center justify-between border-b border-white/10 px-4">
          {!collapsed && (
            <Link href="/" className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#D4AF37]" />
              <span className="text-sm font-semibold tracking-widest uppercase">
                DRIFT <span className="text-[#D4AF37]">ODOO</span>
              </span>
            </Link>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:inline-flex rounded p-1 text-white/70 hover:bg-white/10 hover:text-white"
            aria-label="Toggle sidebar"
          >
            <Menu className="h-4 w-4" />
          </button>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden rounded p-1 text-white/70 hover:bg-white/10"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeModule;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectModule(item.id);
                  setMobileOpen(false);
                }}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-[#D4AF37] text-[#111111] font-semibold"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
                title={collapsed ? item.label : undefined}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-white/70 hover:bg-white/10 hover:text-white"
          >
            <Store className="h-4 w-4 shrink-0" />
            {!collapsed && <span>View Storefront</span>}
          </Link>
        </div>
      </aside>

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E7E2D8] bg-white px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded p-1.5 text-[#111111] hover:bg-[#FAF8F3]"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-1.5 text-xs text-[#6B7280]">
              <span className="font-medium text-[#111111]">{roleLabel}</span>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-semibold text-[#111111]">
                {activeNav?.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {onSearchChange && (
              <div className="relative hidden sm:block">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6B7280]" />
                <input
                  type="text"
                  value={searchQuery || ""}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search records..."
                  className="h-8 w-52 rounded-md border border-[#E7E2D8] bg-[#FAF8F3] pl-8 pr-3 text-xs text-[#111111] placeholder:text-[#6B7280] focus:border-[#111111] focus:outline-none"
                />
              </div>
            )}

            <button
              className="relative rounded-md p-1.5 text-[#6B7280] hover:bg-[#FAF8F3] hover:text-[#111111]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[#D4AF37]" />
            </button>

            <div className="flex items-center gap-2 border-l border-[#E7E2D8] pl-3">
              <div className="hidden md:block text-right">
                <p className="text-xs font-semibold text-[#111111] leading-none">
                  {user?.name}
                </p>
                <p className="text-[11px] text-[#6B7280] mt-0.5">{roleLabel}</p>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-md border border-[#E7E2D8] px-2.5 py-1.5 text-xs font-medium text-[#111111] hover:bg-[#FAF8F3]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-6 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
