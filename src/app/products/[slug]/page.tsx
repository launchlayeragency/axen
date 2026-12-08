import { Suspense } from "react";
import { ProductDetails } from "@/components/ProductDetails";

export default function ProductDetailsPage({ params }: { params: Promise<{ slug:string }> }) {
  return <Suspense fallback={<main className="inner-page"><div className="product-loading">Loading product details…</div></main>}>
    {params.then(({slug})=><ProductDetails slug={slug}/>)}
  </Suspense>;
}
