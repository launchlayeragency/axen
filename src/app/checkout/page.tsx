"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";

type CartItem = { id: string; productId: string; quantity: number; name: string; unitAmount: number };

export default function CheckoutPage() {
  const router=useRouter();
  const [items,setItems] = useState<CartItem[]>([]);
  const [couponCode,setCouponCode] = useState("");
  const [discount,setDiscount] = useState(0);
  const [provider,setProvider] = useState<"stripe"|"paypal">("stripe");
  const [loading,setLoading] = useState(true);
  const [submitting,setSubmitting] = useState(false);
  const [paid,setPaid] = useState(false);
  const [pending,setPending] = useState(false);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const subtotal=items.reduce((sum,item)=>sum+item.unitAmount*item.quantity,0);

  useEffect(()=>{
    let active=true;
    async function loadCheckout() {
      const params=new URLSearchParams(window.location.search);
      const method=params.get("payment");
      const code=params.get("coupon");
      if(code)setCouponCode(code);
      if(method==="cancelled")setNotice("Payment was cancelled. Your cart is unchanged.");

      try {
        if(method==="success"&&params.get("session_id")) {
          const response=await fetch("/api/payments/stripe/confirm",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({sessionId:params.get("session_id")})});
          const result=await response.json().catch(()=>null);
          if(response.status===401){router.push(`/login?next=${encodeURIComponent(window.location.pathname+window.location.search)}`);return}
          if(!response.ok)throw new Error(result?.error??"Unable to verify Stripe payment");
          if(result.paid){if(active)setPaid(true);return}
          if(active)setPending(true);
        }
        if(method==="paypal"&&params.get("order_id")&&params.get("token")) {
          const response=await fetch("/api/payments/paypal/capture",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({orderId:params.get("order_id"),paypalOrderId:params.get("token")})});
          const result=await response.json().catch(()=>null);
          if(response.status===401){router.push(`/login?next=${encodeURIComponent(window.location.pathname+window.location.search)}`);return}
          if(!response.ok)throw new Error(result?.error??"Unable to confirm PayPal payment");
          if(active)setPaid(true);
          return;
        }

        const response=await fetch("/api/cart");
        const data=await response.json().catch(()=>null);
        if(response.status===401){router.push(`/login?next=${encodeURIComponent("/checkout")}`);return}
        if(!response.ok)throw new Error(data?.error??"Unable to load your cart");
        if(active)setItems(data.items);

        if(code) {
          const quote=await fetch("/api/coupons/validate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code})});
          const quoteData=await quote.json().catch(()=>null);
          if(quote.ok&&active)setDiscount(quoteData.discountAmount);
          else if(active){setCouponCode("");setNotice(quoteData?.error??"Coupon is no longer valid.")}
        }
      } catch(cause:unknown) {
        if(active)setError(cause instanceof Error?cause.message:"Unable to prepare checkout");
      } finally {
        if(active)setLoading(false);
      }
    }
    void loadCheckout();
    return ()=>{active=false};
  },[router]);

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setError("");setSubmitting(true);
    try {
      const response=await fetch("/api/checkout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({provider,couponCode:couponCode||undefined})});
      const data=await response.json().catch(()=>null);
      if(response.status===401){router.push(`/login?next=${encodeURIComponent("/checkout")}`);return}
      if(!response.ok)throw new Error(data?.error??"Unable to start secure checkout");
      window.location.assign(data.redirectUrl);
    } catch(cause:unknown) {
      setError(cause instanceof Error?cause.message:"Unable to start secure checkout");
    } finally {setSubmitting(false)}
  }

  return (
    <main className="inner-page"><AppHeader />
      <div className="simple-page-title"><span>SECURE CHECKOUT</span><h1>Complete Your Purchase</h1></div>
      {paid ? <section className="checkout-success"><div>✓</div><h2>Payment confirmed</h2><p>Your order has been paid. Purchased downloads and license keys are now available in your account.</p><Link href="/dashboard">Open your dashboard</Link></section> :
      pending ? <section className="checkout-success"><h2>Payment processing</h2><p>Your payment provider is still confirming the transaction. Please refresh this page shortly before contacting support.</p><Link href="/dashboard">Check your orders</Link></section> :
      <form className="checkout-layout" onSubmit={submit}>
        <div className="checkout-form">
          {error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
          <h2>Payment Method</h2><div className="payment-options"><label><input type="radio" name="payment" value="stripe" checked={provider==="stripe"} onChange={()=>setProvider("stripe")}/><b>Card / Stripe</b><span>Visa, Mastercard and supported cards</span></label><label><input type="radio" name="payment" value="paypal" checked={provider==="paypal"} onChange={()=>setProvider("paypal")}/><b>PayPal</b><span>Pay with your PayPal account</span></label></div>
          <p>Billing details are collected securely by the selected payment provider. AXEN never receives or stores your card details.</p>
        </div>
        <aside className="cart-summary"><h2>Your Order</h2>{loading?<p>Loading saved cart…</p>:items.length?items.map((item)=><div key={item.id}><span>{item.name} × {item.quantity}</span><strong>${(item.unitAmount*item.quantity/100).toFixed(2)}</strong></div>):<p>Your cart is empty. <Link href="/marketplace">Browse products</Link></p>}<div><span>Subtotal</span><strong>${(subtotal/100).toFixed(2)}</strong></div>{discount>0&&<div><span>Coupon discount</span><strong>-${(discount/100).toFixed(2)}</strong></div>}<div className="cart-total"><span>Total</span><strong>${(Math.max(0,subtotal-discount)/100).toFixed(2)}</strong></div><button className="checkout-button" type="submit" disabled={loading||submitting||items.length===0}>{submitting?"Connecting to provider…":"Continue to secure payment"}</button><small className="checkout-safe">Payment is verified by the provider before order fulfillment.</small></aside>
      </form>}
      <AppFooter />
    </main>
  );
}
