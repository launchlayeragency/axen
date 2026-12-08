"use client";

import { useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";

export default function CartPage() {
  const [showGold,setShowGold] = useState(true);
  const [showTrend,setShowTrend] = useState(true);
  const [coupon,setCoupon] = useState("");
  const items = [showGold && {name:"Gold Scalper Pro EA",price:49.99},showTrend && {name:"Smart Trend EA",price:59.99}].filter(Boolean) as {name:string;price:number}[];
  const subtotal = items.reduce((sum,item)=>sum+item.price,0);

  return (
    <main className="inner-page"><AppHeader />
      <div className="simple-page-title"><span>YOUR CART</span><h1>Shopping Cart</h1></div>
      <section className="cart-layout">
        <div className="cart-items">
          {items.length ? items.map((item)=>(
            <article className="cart-item" key={item.name}><div className="cart-thumb">{item.name.startsWith("Gold")?"GOLD":"EA"}</div><div><h3>{item.name}</h3><p>Digital license · Instant download</p><span>Lifetime license</span></div><strong>${item.price.toFixed(2)}</strong><button aria-label={`Remove ${item.name}`} onClick={()=>item.name.startsWith("Gold")?setShowGold(false):setShowTrend(false)}><Trash2 size={16}/></button></article>
          )):<div className="empty-state"><h3>Your cart is empty</h3><Link href="/marketplace">Browse Marketplace</Link></div>}
        </div>
        <aside className="cart-summary"><h2>Order Summary</h2><div><span>Subtotal</span><strong>${subtotal.toFixed(2)}</strong></div><div><span>Discount</span><strong>$0.00</strong></div><div className="coupon-row"><input value={coupon} onChange={(e)=>setCoupon(e.target.value)} placeholder="Coupon code"/><button onClick={()=>setCoupon(coupon.trim())}>Apply</button></div><div className="cart-total"><span>Total</span><strong>${subtotal.toFixed(2)}</strong></div><Link href="/checkout" className="checkout-button">Proceed to Secure Checkout</Link></aside>
      </section>
      <AppFooter />
    </main>
  );
}
