import { Suspense } from "react";
import MarketplaceContent from "./MarketplaceContent";

export default function MarketplacePage() {
  return <Suspense fallback={<main className="inner-page"><p>Loading marketplace…</p></main>}><MarketplaceContent /></Suspense>;
}
