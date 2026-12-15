"use client";

import Link from "next/link";
import { Menu, Search, ShoppingCart, UserRound, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useCurrentUser } from "@/hooks/useCurrentUser";

export function AppHeader() {
  const [open, setOpen] = useState(false);
  const [cartCount, setCartCount] = useState<number | null>(null);
  const { user: account, loaded: accountLoaded, error: accountError, logoutError, signOut } = useCurrentUser();
  const isAdmin = account && ["PRODUCT_MANAGER", "ADMIN", "SUPER_ADMIN"].includes(account.role);

  useEffect(() => {
    let active = true;
    fetch("/api/cart")
      .then(async (response) => {
        if (response.status === 401) return { items: [] };
        if (!response.ok) throw new Error("Unable to load cart count");
        return response.json() as Promise<{ items: Array<{ quantity: number }> }>;
      })
      .then((cart) => {
        if (active) setCartCount(cart.items.reduce((count, item) => count + item.quantity, 0));
      })
      .catch((error: unknown) => {
        if (active) console.error("Cart count request failed", error);
      });
    return () => { active = false; };
  }, []);

  return (
    <header className="header app-header">
      <div className="nav-wrap">
        <Link href="/" className="logo" aria-label="AXENTRALAB home">
          <span className="logo-mark" aria-hidden="true"><i /><i /><i /></span>
          <span className="logo-text"><strong>AXENTRA</strong><b>LAB</b><small>Premium Trading Technology</small></span>
        </Link>
        <nav className={open ? "nav open" : "nav"} aria-label="Main navigation">
          <Link href="/">Home</Link>
          <Link href="/products">Bot Marketplace</Link>
          <Link href="/about">About Us</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/faq">FAQ</Link>
          {account && <div className="mobile-account-links">
            <Link href="/dashboard">My account</Link>
            {isAdmin && <Link href="/admin">Admin panel</Link>}
            <button type="button" onClick={() => void signOut()}>Sign out</button>
          </div>}
        </nav>
        <div className="nav-actions">
          <Link className="icon-button" href="/marketplace" aria-label="Search"><Search size={16} /></Link>
          <Link className="cart-button" href="/cart" aria-label="Shopping cart"><ShoppingCart size={17} />{cartCount !== null && <span>{cartCount}</span>}</Link>
          {accountLoaded && account ? <>
            <Link className="login-button" href="/dashboard"><UserRound size={15} /> My Account</Link>
            {isAdmin && <Link className="login-button" href="/admin">Admin</Link>}
            <button className="login-button" type="button" onClick={() => void signOut()}>Sign out</button>
          </> : accountLoaded && !accountError ? <Link className="login-button" href="/login"><UserRound size={15} /> Login / Register</Link> : null}
          {(accountError || logoutError) && <span role="alert">{accountError || logoutError}</span>}
          <button className="menu-button" aria-label="Toggle navigation" onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
