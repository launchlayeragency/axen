"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";

type CartItem = {
  id: string;
  productId: string;
  quantity: number;
  name: string;
  slug: string;
  unitAmount: number;
  imageUrl: string | null;
};

export default function CartPage() {
  const router=useRouter();
  const [items,setItems] = useState<CartItem[]>([]);
  const [loading,setLoading] = useState(true);
  const [busyItem,setBusyItem] = useState("");
  const [coupon,setCoupon] = useState("");
  const [discount,setDiscount] = useState(0);
  const [couponBusy,setCouponBusy] = useState(false);
  const [notice,setNotice] = useState("");
  const [error,setError] = useState("");
  const subtotal = items.reduce((sum,item)=>sum+item.unitAmount*item.quantity,0);

  useEffect(()=>{
    let active=true;
    fetch("/api/cart").then(async(response)=>{
      const data=await response.json().catch(()=>null);
      if(response.status===401){if(active)setNotice("Login to view your saved cart.");return null}
      if(!response.ok)throw new Error(data?.error??"Unable to load your cart");
      return data as {items:CartItem[]};
    }).then((data)=>{if(active&&data)setItems(data.items)}).catch((cause:unknown)=>{
      if(active)setError(cause instanceof Error?cause.message:"Unable to load your cart");
    }).finally(()=>{if(active)setLoading(false)});
    return ()=>{active=false};
  },[]);

  async function removeItem(productId:string) {
    setBusyItem(productId);setError("");setNotice("");
    try {
      const response=await fetch("/api/cart",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({productId})});
      const data=await response.json().catch(()=>null);
      if(response.status===401){router.push(`/login?next=${encodeURIComponent("/cart")}`);return}
      if(!response.ok)throw new Error(data?.error??"Unable to update your cart");
      setItems(data.items);
      setDiscount(0);
    } catch(cause:unknown) {
      setError(cause instanceof Error?cause.message:"Unable to update your cart");
    } finally {setBusyItem("")}
  }

  async function applyCoupon() {
    setError("");setNotice("");setCouponBusy(true);
    try {
      const response=await fetch("/api/coupons/validate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:coupon})});
      const data=await response.json().catch(()=>null);
      if(response.status===401){router.push(`/login?next=${encodeURIComponent("/cart")}`);return}
      if(!response.ok)throw new Error(data?.error??"Coupon could not be applied");
      setCoupon(data.code);setDiscount(data.discountAmount);setNotice("Coupon applied.");
    } catch(cause:unknown) {
      setDiscount(0);setError(cause instanceof Error?cause.message:"Coupon could not be applied");
    } finally {setCouponBusy(false)}
  }

  return (
    <main className="inner-page"><AppHeader />
      <div className="simple-page-title"><span>YOUR CART</span><h1>Shopping Cart</h1></div>
      <section className="cart-layout">
        <div className="cart-items">
          {error&&<p role="alert">{error}</p>}
          {notice&&<p role="status">{notice} <Link href="/login">Login</Link></p>}
          {loading?<div className="empty-state"><p>Loading your saved cart…</p></div>:items.length ? items.map((item)=>(
            <article className="cart-item" key={item.id}><div className="cart-thumb">{item.name.slice(0,4).toUpperCase()}</div><div><h3>{item.name}</h3><p>Digital license · Quantity {item.quantity}</p><Link href={`/products/${item.slug}`}>View product</Link></div><strong>${((item.unitAmount*item.quantity)/100).toFixed(2)}</strong><button aria-label={`Remove ${item.name}`} disabled={busyItem===item.productId} onClick={()=>removeItem(item.productId)}><Trash2 size={16}/></button></article>
          )):<div className="empty-state"><h3>Your cart is empty</h3><Link href="/marketplace">Browse Marketplace</Link></div>}
        </div>
        <aside className="cart-summary"><h2>Order Summary</h2><div><span>Subtotal</span><strong>${(subtotal/100).toFixed(2)}</strong></div><div><span>Discount</span><strong>-${(discount/100).toFixed(2)}</strong></div><div className="coupon-row"><input value={coupon} onChange={(e)=>{setCoupon(e.target.value);setDiscount(0)}} placeholder="Coupon code"/><button type="button" disabled={couponBusy} onClick={applyCoupon}>{couponBusy?"Checking…":"Apply"}</button></div><div className="cart-total"><span>Total</span><strong>${(Math.max(0,subtotal-discount)/100).toFixed(2)}</strong></div>{items.length>0?<Link href={`/checkout${coupon?`?coupon=${encodeURIComponent(coupon)}`:""}`} className="checkout-button">Proceed to Secure Checkout</Link>:<span className="checkout-button" aria-disabled="true">Proceed to Secure Checkout</span>}</aside>
      </section>
      <AppFooter />
    </main>
  );
}
