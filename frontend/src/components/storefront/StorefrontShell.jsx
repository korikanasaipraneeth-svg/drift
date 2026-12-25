"use client";

import StorefrontHeader from "./StorefrontHeader";
import Footer from "@/components/layout/Footer";

export default function StorefrontShell({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-offwhite text-ink">
      <StorefrontHeader />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
