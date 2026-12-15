"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { Check, Heart, ShieldCheck, ShoppingCart } from "lucide-react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";

type ProductDetailsData = {
  id?: string;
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
  rating?: number | null;
  reviewCount?: number;
};
type ProductReview = { id: string; name: string; rating: number; content: string; createdAt: string };

export function ProductDetails({ slug }: { slug:string }) {
  const router = useRouter();
  const [product,setProduct] = useState<ProductDetailsData | null>(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [addingToCart,setAddingToCart] = useState(false);
  const [reviews,setReviews] = useState<ProductReview[]>([]);
  const [reviewRating,setReviewRating] = useState(5);
  const [reviewContent,setReviewContent] = useState("");
  const [reviewMessage,setReviewMessage] = useState("");
  const [reviewError,setReviewError] = useState("");
  const [wishlistMessage,setWishlistMessage] = useState("");

  async function addToCart(andCheckout = false) {
    if (!product) return;
    setAddingToCart(true);
    setError("");
    try {
      const response = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productSlug: product.slug }),
      });
      const data = await response.json().catch(() => null);
      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      if (!response.ok) throw new Error(data?.error ?? "Unable to add this product to your cart");
      if (andCheckout) router.push("/checkout");
      else router.push("/cart");
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Unable to add this product to your cart");
    } finally {
      setAddingToCart(false);
    }
  }

  async function addToWishlist() {
    if (!product) return;
    setWishlistMessage("");
    try {
      const response = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productSlug: product.slug }),
      });
      const data = await response.json().catch(() => null);
      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      if (!response.ok) throw new Error(data?.error ?? "Unable to save product");
      setWishlistMessage("Saved to your wishlist.");
    } catch (cause: unknown) {
      setWishlistMessage(cause instanceof Error ? cause.message : "Unable to save product");
    }
  }

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();setReviewError("");setReviewMessage("");
    if (!product?.id) {
      setReviewError("Product reviews are unavailable until the database catalog is configured.");
      return;
    }
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, rating: reviewRating, content: reviewContent }),
      });
      const data = await response.json().catch(() => null);
      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      if (!response.ok) throw new Error(data?.error ?? "Unable to submit review");
      setReviewMessage(data.message);
      setReviewContent("");
    } catch (cause: unknown) {
      setReviewError(cause instanceof Error ? cause.message : "Unable to submit review");
    }
  }

  useEffect(()=>{
    let active=true;
    fetch(`/api/products/${encodeURIComponent(slug)}`).then(async(response)=>{
      const data=await response.json().catch(()=>null);
      if(!response.ok) throw new Error(data?.error ?? "Product not found");
      return data as ProductDetailsData;
    }).then(async(data)=>{
      if(active)setProduct(data);
      if(data.id) {
        try {
          const response=await fetch(`/api/reviews?product=${encodeURIComponent(data.slug)}`);
          const result=await response.json().catch(()=>null);
          if(!response.ok)throw new Error(result?.error??"Unable to load reviews");
          if(active)setReviews(result.reviews as ProductReview[]);
        } catch(cause:unknown) {
          if(active)console.error("Product reviews could not be loaded",cause);
        }
      }
    }).catch((cause:unknown)=>{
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
            <div className="detail-rating"><span>{product.rating===null||product.rating===undefined?"No published verified reviews":`${product.rating.toFixed(1)} / 5 · ${product.reviewCount??0} verified reviews`}</span></div>
            <p>{product.description}</p>
            <div className="compatibility"><span><b>Platform</b>{product.platform}</span><span><b>Symbols</b>{product.extra || "See product guide"}</span><span><b>Timeframe</b>{product.timeframe || "Configurable"}</span></div>
            <div className="detail-price"><strong>${product.price.toFixed(2)}</strong>{product.oldPrice!==null&&<del>${product.oldPrice.toFixed(2)}</del>}</div>
            <div className="detail-actions"><button className="buy-button" type="button" disabled={addingToCart} onClick={()=>addToCart(true)}>{addingToCart?"Working…":"Buy Now"}</button><button className="cart-button-detail" type="button" disabled={addingToCart} onClick={()=>addToCart()}><ShoppingCart size={16}/>Add to Cart</button><button className="cart-button-detail" type="button" onClick={()=>void addToWishlist()}><Heart size={16}/>Wishlist</button></div>
            {error&&<p role="alert">{error}</p>}
            {wishlistMessage&&<p role="status">{wishlistMessage}</p>}
            <div className="secure-note"><ShieldCheck size={17}/> Secure checkout · Private downloads and license management</div>
          </div>
        </section>
        <section className="detail-sections">
          <article><h2>Product Details</h2><p>{product.summary || product.copy}</p><div className="feature-grid">{["Platform compatibility","Private file delivery","License management","Customer support"].map(feature=><span key={feature}><Check size={15}/>{feature}</span>)}</div></article>
          <article><h2>Included with Your Purchase</h2><div className="included-grid"><span><ShieldCheck/>Secure checkout</span><span><Check/>Product license</span><span><Check/>Private download access</span></div></article>
          <article><h2>Verified customer reviews</h2>{reviews.length?reviews.map((review)=><div key={review.id}><b>{review.name} · {review.rating}/5</b><p>{review.content}</p></div>):<p>No published verified customer reviews yet.</p>}<form onSubmit={submitReview}><label>Rating<select value={reviewRating} onChange={(event)=>setReviewRating(Number(event.target.value))}><option value={5}>5 stars</option><option value={4}>4 stars</option><option value={3}>3 stars</option><option value={2}>2 stars</option><option value={1}>1 star</option></select></label><label>Your review<textarea value={reviewContent} onChange={(event)=>setReviewContent(event.target.value)} minLength={10} maxLength={2000} required rows={4}/></label><button type="submit">Submit verified review</button>{reviewError&&<p role="alert">{reviewError}</p>}{reviewMessage&&<p role="status">{reviewMessage}</p>}</form></article>
          <article className="risk-warning"><b>Trading risk disclaimer</b><p>Past performance does not guarantee future results. Trading involves significant financial risk.</p></article>
        </section>
      </>}
      <AppFooter />
    </main>
  );
}
