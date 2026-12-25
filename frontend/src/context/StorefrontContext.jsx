"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";

const StorefrontContext = createContext(null);

export function StorefrontProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [cart, setCart] = useState({
    items: [],
    savedForLater: [],
    summary: { itemCount: 0, subtotal: 0, discount: 0, tax: 0, shipping: 0, giftCardApplied: 0, total: 0 },
  });
  const [wishlistIds, setWishlistIds] = useState([]);
  const [compareIds, setCompareIds] = useState([]);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setAuthLoaded(true);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setCart(data);
      }
    } catch {
      // ignore
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    try {
      const res = await fetch("/api/customer/portal", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setWishlistIds((data.wishlist || []).map((p) => p.id));
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    refreshAuth();
    refreshCart();
    try {
      const saved = JSON.parse(localStorage.getItem("drift_compare") || "[]");
      if (Array.isArray(saved)) setCompareIds(saved);
    } catch {
      // ignore
    }
  }, [refreshAuth, refreshCart]);

  useEffect(() => {
    if (user) refreshWishlist();
    else setWishlistIds([]);
  }, [user, refreshWishlist]);

  const cartAction = async (payload) => {
    const res = await fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Cart update failed");
    setCart(data);
    return data;
  };

  const addToCart = (productId, quantity = 1, variant = { color: "Obsidian Black", size: "M" }) =>
    cartAction({ action: "add", productId, quantity, variant });

  const toggleWishlist = async (productId) => {
    if (!user) {
      window.location.href = `/sign-in?next=${encodeURIComponent(window.location.pathname)}`;
      return;
    }
    const res = await fetch("/api/customer/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_wishlist", productId }),
    });
    if (res.ok) {
      const data = await res.json();
      setWishlistIds(data.wishlistIds || []);
    }
  };

  const toggleCompare = (productId) => {
    setCompareIds((prev) => {
      const next = prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev.slice(-3), productId];
      try {
        localStorage.setItem("drift_compare", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <StorefrontContext.Provider
      value={{
        user,
        authLoaded,
        cart,
        wishlistIds,
        compareIds,
        refreshAuth,
        refreshCart,
        refreshWishlist,
        cartAction,
        addToCart,
        toggleWishlist,
        toggleCompare,
      }}
    >
      {children}
    </StorefrontContext.Provider>
  );
}

export function useStorefront() {
  const ctx = useContext(StorefrontContext);
  if (!ctx) {
    throw new Error("useStorefront must be used within StorefrontProvider");
  }
  return ctx;
}
