"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Download, ShieldCheck, ShoppingCart } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";

type ProductDetailsData = {
  name: string;
  slug: string;
  category: string;
  platform: string;
  extra: string;
  timeframe?: string;
  price: number;
  oldPrice: number | null;
  badge: string;
  color: string;
  copy: string;
  summary?: string;
  description: string;
  imageUrl: string | null;
};

export function ProductDetails({ slug }: { slug:string }) {
  const [product,setProduct] = useState<ProductDetailsData | null>(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");

  useEffect(()=>{
    let active=true;
    fetch(`/api/products/${encodeURIComponent(slug)}`).then(async(response)=>{
      const data=await response.json().catch(()=>null);
      if(!response.ok) throw new Error(data?.error ?? "Product not found");
      return data as ProductDetailsData;
    }).then((data)=>{if(active)setProduct(data)}).catch((cause:unknown)=>{
      if(active)setError(cause instanceof Error?cause.message:"Unable to load this product");
    }).finally(()=>{if(active)setLoading(false)});
    return ()=>{active=false};
  },[slug]);

  return (
    <main className="inner-page">
      <AppHeader />
      {loading ? <div className="product-loading">Loading product details…</div> : error || !product ? <div className="product-loading" role="alert">{error || "Product not found"}</div> : <>
        <div className="breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/products">Marketplace</Link><span>/</span><b>{product.name}</b></div>
        <section className="product-detail">
          <div className={`detail-gallery art-${product.color}`}>
            <span className="detail-badge">{product.badge || product.platform}</span>{!product.imageUrl&&<b>{product.name}</b>}
            {product.imageUrl&&<Image src={product.imageUrl} alt={product.name} fill unoptimized sizes="(max-width: 700px) 100vw, 50vw" />}
          </div>
          <div className="detail-info">
            <span className="detail-category">{product.category}</span><h1>{product.name}</h1>
            <div className="detail-rating"><span>No published verified reviews</span></div>
            <p>{product.description}</p>
            <div className="compatibility"><span><b>Platform</b>{product.platform}</span><span><b>Symbols</b>{product.extra || "See product guide"}</span><span><b>Timeframe</b>{product.timeframe || "Configurable"}</span></div>
            <div className="detail-price"><strong>${product.price.toFixed(2)}</strong>{product.oldPrice!==null&&<del>${product.oldPrice.toFixed(2)}</del>}</div>
            <div className="detail-actions"><Link className="buy-button" href="/checkout">Buy Now</Link><Link className="cart-button-detail" href="/cart"><ShoppingCart size={16}/>Add to Cart</Link></div>
            <div className="secure-note"><ShieldCheck size={17}/> Secure checkout · Instant digital download</div>
          </div>
        </section>
        <section className="detail-sections">
          <article><h2>Product Features</h2><p>{product.summary || product.copy}</p><div className="feature-grid">{["Flexible risk controls","Easy installation","Product updates","Customer support"].map(feature=><span key={feature}><Check size={15}/>{feature}</span>)}</div></article>
          <article><h2>Included with Your Purchase</h2><div className="included-grid"><span><Download/>Digital software file</span><span><ShieldCheck/>License documentation</span><span><Check/>Installation guide</span></div></article>
          <article className="risk-warning"><b>Trading risk disclaimer</b><p>Past performance does not guarantee future results. Trading involves significant financial risk.</p></article>
        </section>
      </>}
      <AppFooter />
    </main>
  );
}
