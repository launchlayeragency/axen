"use client";

import { useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";

export default function CheckoutPage() {
  const [placed,setPlaced] = useState(false);
  return (
    <main className="inner-page"><AppHeader />
      <div className="simple-page-title"><span>SECURE CHECKOUT</span><h1>Complete Your Purchase</h1></div>
      {placed ? <section className="checkout-success"><div>✓</div><h2>Order prepared</h2><p>Your payment details have been submitted. A secure payment provider will confirm this order before download access is granted.</p><button onClick={()=>setPlaced(false)}>Return to checkout</button></section> :
      <form className="checkout-layout" onSubmit={(e)=>{e.preventDefault();setPlaced(true)}}>
        <div className="checkout-form">
          <h2>Billing Information</h2><div className="form-grid"><label>Full name<input required placeholder="Your full name"/></label><label>Email address<input required type="email" placeholder="you@example.com"/></label><label>Billing country<select><option>Bangladesh</option><option>United States</option><option>United Kingdom</option><option>United Arab Emirates</option></select></label><label>Phone number<input type="tel" placeholder="+880"/></label></div>
          <h2>Payment Method</h2><div className="payment-options"><label><input type="radio" name="payment" defaultChecked/><b>Card / Stripe</b><span>Visa, Mastercard and supported cards</span></label><label><input type="radio" name="payment"/><b>PayPal</b><span>Pay with your PayPal account</span></label><label><input type="radio" name="payment"/><b>Manual Payment</b><span>Bank transfer or local payment verification</span></label></div>
        </div>
        <aside className="cart-summary"><h2>Your Order</h2><div><span>Gold Scalper Pro EA</span><strong>$49.99</strong></div><div><span>Smart Trend EA</span><strong>$59.99</strong></div><div className="cart-total"><span>Total</span><strong>$109.98</strong></div><button className="checkout-button" type="submit">Place Secure Order</button><small className="checkout-safe">No card details are stored on this website.</small></aside>
      </form>}
      <AppFooter />
    </main>
  );
}
