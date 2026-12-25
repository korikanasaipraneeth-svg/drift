import { Suspense } from "react";
import StorefrontShell from "@/components/storefront/StorefrontShell";
import ShopCatalogueClient from "@/components/storefront/ShopCatalogueClient";

export default function BrandPage({ params }) {
  const slug = decodeURIComponent(params.slug || "");
  const title = slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return (
    <StorefrontShell>
      <Suspense fallback={<div className="p-12 text-center text-sm text-ink/60">Loading brand...</div>}>
        <ShopCatalogueClient initialBrand={slug} title={title || "Brand"} />
      </Suspense>
    </StorefrontShell>
  );
}
