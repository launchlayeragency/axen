"use client";

import Link from "next/link";
import { Menu, Search, ShoppingCart, UserRound, X } from "lucide-react";
import { useState } from "react";

export function AppHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="header app-header">
      <div className="nav-wrap">
        <Link href="/" className="logo" aria-label="AXENTRALAB home">
          <span className="logo-mark" aria-hidden="true"><i /><i /><i /></span>
          <span className="logo-text"><strong>AXENTRA</strong><b>LAB</b><small>Premium Trading Technology</small></span>
        </Link>
        <nav className={open ? "nav open" : "nav"} aria-label="Main navigation">
          <Link href="/">Home</Link>
          <Link href="/products">Marketplace</Link>
          <Link href="/about">About Us</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/faq">FAQ</Link>
        </nav>
        <div className="nav-actions">
          <Link className="icon-button" href="/marketplace" aria-label="Search"><Search size={16} /></Link>
          <Link className="cart-button" href="/cart" aria-label="Shopping cart"><ShoppingCart size={17} /><span>2</span></Link>
          <Link className="login-button" href="/dashboard"><UserRound size={15} /> Login / Register</Link>
          <button className="menu-button" aria-label="Toggle navigation" onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
