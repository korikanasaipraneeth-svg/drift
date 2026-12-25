import { Suspense } from "react";
import StorefrontShell from "@/components/storefront/StorefrontShell";
import ShopCatalogueClient from "@/components/storefront/ShopCatalogueClient";

export default function ShopPage() {
  return (
    <StorefrontShell>
      <Suspense fallback={<div className="p-12 text-center text-sm text-ink/60">Loading catalogue...</div>}>
        <ShopCatalogueClient title="All Products" />
      </Suspense>
    </StorefrontShell>
  );
}
