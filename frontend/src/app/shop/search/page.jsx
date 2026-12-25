import { Suspense } from "react";
import StorefrontShell from "@/components/storefront/StorefrontShell";
import ShopCatalogueClient from "@/components/storefront/ShopCatalogueClient";

export default function SearchPage() {
  return (
    <StorefrontShell>
      <Suspense fallback={<div className="p-12 text-center text-sm text-ink/60">Searching...</div>}>
        <ShopCatalogueClient title="Search Results" />
      </Suspense>
    </StorefrontShell>
  );
}
