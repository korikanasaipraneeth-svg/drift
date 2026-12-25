"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  FileText,
  CreditCard,
  Truck,
  MapPin,
  Heart,
  Star,
  RotateCcw,
  Wallet,
  Gift,
  LifeBuoy,
  User,
  Shield,
} from "lucide-react";
import StorefrontShell from "@/components/storefront/StorefrontShell";
import { useStorefront } from "@/context/StorefrontContext";

const NAV_ITEMS = [
  { label: "Overview", href: "/my/account", icon: LayoutDashboard },
  { label: "My Orders", href: "/my/orders", icon: Package },
  { label: "My Invoices", href: "/my/invoices", icon: FileText },
  { label: "My Payments", href: "/my/payments", icon: CreditCard },
  { label: "My Deliveries", href: "/my/deliveries", icon: Truck },
  { label: "My Addresses", href: "/my/addresses", icon: MapPin },
  { label: "My Wishlist", href: "/wishlist", icon: Heart },
  { label: "My Reviews", href: "/my/reviews", icon: Star },
  { label: "My Returns", href: "/my/returns", icon: RotateCcw },
  { label: "My eWallet", href: "/my/ewallet", icon: Wallet },
  { label: "Gift Cards", href: "/my/gift-cards", icon: Gift },
  { label: "Support", href: "/my/support", icon: LifeBuoy },
  { label: "Profile", href: "/my/profile", icon: User },
  { label: "Security", href: "/my/security", icon: Shield },
];

export default function CustomerAccountLayout({ title, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, authLoaded } = useStorefront();

  useEffect(() => {
    if (authLoaded && !user) {
      router.replace(`/sign-in?next=${encodeURIComponent(pathname)}`);
    }
  }, [authLoaded, user, pathname, router]);

  if (!authLoaded || !user) {
    return (
      <StorefrontShell>
        <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-ink/60">
          Verifying customer session...
        </div>
      </StorefrontShell>
    );
  }

  return (
    <StorefrontShell>
      <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
        {/* Breadcrumb */}
        <nav className="mb-4 flex items-center gap-2 text-xs text-ink/50">
          <Link href="/" className="hover:text-ink">Home</Link>
          <span>/</span>
          <Link href="/my/account" className="hover:text-ink">My Account</Link>
          {title && (
            <>
              <span>/</span>
              <span className="text-ink">{title}</span>
            </>
          )}
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
          {/* Sidebar */}
          <aside className="rounded-3xl border border-black/10 bg-white p-4 h-fit">
            <div className="mb-4 border-b border-black/5 px-3 pb-3">
              <p className="font-semibold text-ink">{user.name}</p>
              <p className="truncate text-xs text-ink/50">{user.email}</p>
            </div>
            <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                      active ? "bg-ink text-white" : "text-ink/75 hover:bg-black/5 hover:text-ink"
                    }`}
                  >
                    <Icon size={15} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {title && <h1 className="mb-6 font-serif text-3xl font-semibold text-ink">{title}</h1>}
            {children}
          </div>
        </div>
      </div>
    </StorefrontShell>
  );
}
