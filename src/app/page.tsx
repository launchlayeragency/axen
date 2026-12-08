"use client";

import { useState } from "react";
import { motion } from "motion/react";
import Link from "next/link";
import {
  ArrowRight, BarChart3, Bolt,   ChevronDown,
  Headphones, Menu, Search, ShieldCheck, ShoppingCart, Star, UserRound,
  X, Zap, RefreshCw, Gem, Gift, GraduationCap, Wrench, Activity,
} from "lucide-react";

const products = [
  { name:"Gold Scalper Pro EA", type:"MT5", extra:"XAUUSD", price:"$49.99", old:"$69.99", badge:"Best Seller", color:"gold", copy:"High-probability EA for ultra-fast execution" },
  { name:"Smart Trend EA", type:"MT5", extra:"Multi-Asset", price:"$59.99", old:"$79.99", badge:"Popular", color:"blue", copy:"Ride the trend with smart filters & risk control" },
  { name:"SMC FVG Indicator", type:"MT5", extra:"Multi-Asset", price:"$29.99", old:"$39.99", badge:"New", color:"purple", copy:"Smart Money Concepts with FVG detection" },
  { name:"ORB Strategy Pro", type:"TradingView", extra:"Pine Script", price:"$24.99", old:"$34.99", badge:"Pine Script", color:"red", copy:"Opening Range Breakout for high probability trades" },
];

const categories = [
  { label:"MT5 Expert Advisors", icon:Activity },
  { label:"MT5 Indicators", icon:BarChart3 },
  { label:"MT4 Expert Advisors", icon:Activity },
  { label:"TradingView Scripts", icon:Activity },
  { label:"Trading Tools", icon:Wrench },
  { label:"Education", icon:GraduationCap },
  { label:"Special Offers", icon:Gift, special:true },
];

function Logo() {
  return (
    <Link href="/" className="logo" aria-label="AXENTRALAB home">
      <span className="logo-mark" aria-hidden="true"><i/><i/><i/></span>
      <span className="logo-text"><strong>AXENTRA</strong><b>LAB</b><small>Premium Trading Technology</small></span>
    </Link>
  );
}

function ProductArt({ color }: { color:string }) {
  return (
    <div className={`product-art art-${color}`} aria-hidden="true">
      {color==="gold" && <div className="gold-bull">GOLD</div>}
      {color==="blue" && <div className="candles"><i/><i/><i/><i/><i/><i/></div>}
      {color==="purple" && <div className="cube"><i/><i/><i/></div>}
      {color==="red" && <div className="range-chart"><i/><i/><i/></div>}
    </div>
  );
}

export default function Home() {
  const [menuOpen,setMenuOpen] = useState(false);
  const [searchOpen,setSearchOpen] = useState(false);

  return (
    <main className="site-shell">
      <div className="announcement">
        <span>📣 <b>Limited Time Offer:</b> Get <strong>30% OFF</strong> on all EA Products! Use Code: <b>AXN30</b></span>
        <div className="countdown"><b>Ends In:</b><span>02d</span><span>12h</span><span>45m</span><span>30s</span></div>
        <div className="utility-links"><a href="#support">Help</a><i/><a href="#documentation">Documentation</a><i/><a href="#support">Support</a><Headphones size={13}/></div>
      </div>

      <header className="header">
        <div className="nav-wrap">
          <Logo/>
          <nav className={menuOpen?"nav open":"nav"} aria-label="Main navigation">
            <Link className="active" href="/">Home</Link>
            <Link href="/products">Products <ChevronDown size={13}/></Link>
            <Link href="/products?platform=MT5">Solutions <ChevronDown size={13}/></Link>
            <Link href="/documentation">Resources <ChevronDown size={13}/></Link>
            <Link href="/about">About Us</Link><Link href="/contact">Contact</Link>
          </nav>
          <div className="nav-actions">
            <button className="icon-button" aria-label="Search" onClick={()=>setSearchOpen(!searchOpen)}><Search size={16}/></button>
            {searchOpen && <form className="search-pop" onSubmit={(event)=>event.preventDefault()}><input autoFocus aria-label="Search products" placeholder="Search products..."/></form>}
            <Link className="cart-button" href="/cart" aria-label="Shopping cart"><ShoppingCart size={17}/><span>2</span></Link>
            <Link className="login-button" href="/dashboard"><UserRound size={15}/> Login / Register</Link>
            <button className="menu-button" aria-label="Toggle menu" onClick={()=>setMenuOpen(!menuOpen)}>{menuOpen?<X/>:<Menu/>}</button>
          </div>
        </div>
      </header>

      <section className="hero">
        <div className="market-grid" aria-hidden="true"/>
        <div className="hero-inner">
          <motion.div className="hero-copy" initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} transition={{duration:.65}}>
            <h1>Trade Smarter.<br/><span>Automate Better.</span></h1>
            <p>Discover premium trading algorithms, Expert Advisors,<br className="desktop-break"/> indicators and advanced trading tools built for modern traders.</p>
            <div className="hero-buttons">
              <Link className="primary-button" href="/products"><Zap size={15} fill="currentColor"/> Explore Products <ArrowRight size={15}/></Link>
              <a className="secondary-button" href="#experts"><BarChart3 size={16}/> Browse Expert Advisors</a>
            </div>
            <div className="trust-row">
              <span><ShieldCheck size={21}/><small><b>100% Secure</b><br/>Payments</small></span>
              <span><Bolt size={21} fill="currentColor"/><small><b>Instant</b><br/>Downloads</small></span>
              <span><Headphones size={21}/><small><b>Professional</b><br/>Support</small></span>
              <span><Star size={20} fill="currentColor"/><small><b>Verified</b><br/>Customer Reviews</small></span>
            </div>
          </motion.div>

          <motion.div className="hero-visual" initial={{opacity:0,x:24}} animate={{opacity:1,x:0}} transition={{duration:.8,delay:.1}} aria-label="Trading platform preview">
            <div className="chart-bg">
              <svg viewBox="0 0 520 270" role="img" aria-label="Market chart">
                <defs><linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2c69ff" stopOpacity=".38"/><stop offset="1" stopColor="#151a35" stopOpacity="0"/></linearGradient></defs>
                <path d="M0 236 C45 205 64 222 98 188 S142 205 176 150 S228 178 260 126 S322 150 352 92 S408 112 520 34 L520 270 L0 270 Z" fill="url(#chartFill)"/>
                <path d="M0 236 C45 205 64 222 98 188 S142 205 176 150 S228 178 260 126 S322 150 352 92 S408 112 520 34" fill="none" stroke="#4c7fff" strokeWidth="3"/>
                {[80,125,170,215,260,305,350,395,440,485].map((x,i)=><g key={x}><rect x={x} y={210-i*10-(i%3)*12} width="7" height={48+i*5} rx="2" fill={i%3?"#ef4d83":"#20c9a6"}/><line x1={x+3} y1={200-i*10-(i%3)*12} x2={x+3} y2={260-i*8} stroke={i%3?"#ef4d83":"#20c9a6"}/></g>)}
              </svg>
            </div>
            <div className="platform-card"><div className="platform-tabs"><i/><i/><i/><i/></div><b>MT5</b><div className="platform-chart">{[44,55,38,65,48,72,58,82,62,92,78,108,96,124,112,138].map((h,i)=><span key={i} style={{height:h/2}}/>)}</div></div>
            <div className="platform-float mt5"><span>♟</span><b>MetaTrader 5</b></div>
            <div className="platform-float mt4"><span>♟</span><b>MetaTrader 4</b></div>
            <div className="trend-arrow">➤</div><div className="tv-badge"><b>TV</b><span>TradingView</span></div>
            <div className="marketplace-badge"><BarChart3 size={35}/><span><b>Premium Trading</b><small>Software Marketplace</small></span></div>
          </motion.div>
        </div>
      </section>

      <section className="trust-stats" aria-label="Platform highlights">
        <article><strong>Digital Catalog</strong><span>Trading Products</span></article>
        <article><strong>24/7</strong><span>Download Access</span></article>
        <article><strong>Secure</strong><span>Payment System</span></article>
        <article><strong>Fast</strong><span>Customer Support</span></article>
      </section>

      <section className="featured" id="products">
        <div className="section-heading"><div><h2>Featured Products</h2><p>Premium tools for professional traders</p></div><Link href="/products" className="outline-button">View All Products <ArrowRight size={14}/></Link></div>
        <div className="product-grid">
          {products.map((product)=>(
            <motion.article className="product-card" key={product.name} whileHover={{y:-5}} transition={{duration:.2}}>
              <span className={`product-badge badge-${product.color}`}>{product.badge}</span><ProductArt color={product.color}/>
              <div className="product-info">
                <h3>{product.name}</h3><p>{product.copy}</p>
                <div className="tags"><span>{product.type}</span><span>{product.extra}</span></div>
                <div className="rating"><small>No published rating</small></div>
                <div className="price-row"><strong>{product.price}</strong><del>{product.old}</del><em>-25%</em><Link href={`/product/${["gold-scalper-pro-ea","smart-trend-ea","smc-fvg-indicator","orb-strategy-pro"][products.indexOf(product)]}`}>Buy Now <ArrowRight size={10}/></Link></div>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="categories" id="solutions">
        {categories.map((category)=>{const Icon=category.icon;return <a href="#marketplace" className={category.special?"category special":"category"} key={category.label}><Icon size={23}/><span>{category.label}</span>{category.special&&<Gift className="gift-icon" size={32}/>}</a>})}
      </section>

      <section className="home-section best-sellers">
        <div className="section-heading"><div><h2>Best Selling Products</h2><p>Popular Expert Advisors and trading tools</p></div><Link href="/products?sort=best-selling" className="outline-button">Explore Best Sellers <ArrowRight size={14}/></Link></div>
        <div className="mini-product-row">{products.slice(0,3).map((product)=><article className="mini-product" key={product.name}><span>{product.badge}</span><h3>{product.name}</h3><p>{product.type} · {product.extra}</p><strong>{product.price}</strong><Link href={`/products/${["gold-scalper-pro-ea","smart-trend-ea","smc-fvg-indicator"][products.slice(0,3).indexOf(product)]}`}>View Product</Link></article>)}</div>
      </section>

      <section className="home-section new-arrivals">
        <div className="section-heading"><div><h2>New Arrivals</h2><p>Recently released EA and indicator updates</p></div><Link href="/updates" className="outline-button">View Updates <ArrowRight size={14}/></Link></div>
        <div className="mini-product-row">{[products[2],products[3],products[1]].map((product)=><article className="mini-product" key={product.name}><span>New Release</span><h3>{product.name}</h3><p>{product.type} · {product.extra}</p><strong>{product.price}</strong><Link href={`/products/${["smc-fvg-indicator","orb-strategy-pro","smart-trend-ea"][[products[2],products[3],products[1]].indexOf(product)]}`}>View Product</Link></article>)}</div>
      </section>

      <section className="home-section comparison-section">
        <div className="section-heading"><div><h2>Compare Trading Products</h2><p>Select the right platform and pricing model</p></div></div>
        <div className="comparison-table"><div className="comparison-head"><b>Product</b><b>Platform</b><b>Timeframe</b><b>License</b><b>Price</b></div><div><span>Gold Scalper Pro EA</span><span>MT5</span><span>Configurable</span><span>Lifetime</span><strong>$49.99</strong></div><div><span>Smart Trend EA</span><span>MT5</span><span>Configurable</span><span>Lifetime</span><strong>$59.99</strong></div><div><span>ORB Strategy Pro</span><span>TradingView</span><span>Configurable</span><span>One-time</span><strong>$24.99</strong></div></div>
      </section>

      <section className="proof-strip"><article className="why"><h3>Why Choose AXENTRALAB?</h3><div className="benefits"><span><ShieldCheck/><b>Secure Downloads</b></span><span><Gem/><b>Verified Payments</b></span><span><Zap/><b>License Management</b></span><span><RefreshCw/><b>Free Product Updates</b></span><span><Headphones/><b>Professional Support</b></span></div></article></section>

      <section className="home-section how-it-works">
        <div className="section-heading"><div><h2>How It Works</h2><p>From product selection to activation</p></div></div>
        <div className="steps-row">{[["1","Choose Your Product"],["2","Complete Secure Payment"],["3","Download Your EA"],["4","Activate Your License"],["5","Start Using Your Software"]].map(([number,label])=><article key={number}><strong>{number}</strong><span>{label}</span></article>)}</div>
      </section>

      <section className="home-section performance-showcase">
        <div className="section-heading"><div><h2>Backtest &amp; Performance Showcase</h2><p>Verified reports appear only when a publisher provides them</p></div></div>
        <div className="performance-empty"><BarChart3 size={34}/><div><h3>No public performance report published</h3><p>Past performance does not guarantee future results. Trading involves significant financial risk.</p></div></div>
      </section>

      <section className="home-section customer-reviews">
        <div className="section-heading"><div><h2>Customer Reviews</h2><p>Verified purchase reviews</p></div></div>
        <div className="reviews-empty">No published verified customer reviews yet.</div>
      </section>

      <section className="home-section faq-preview">
        <div className="section-heading"><div><h2>Frequently Asked Questions</h2><p>Installation, licenses, payment, refunds and updates</p></div><Link href="/help" className="outline-button">Open Help Center <ArrowRight size={14}/></Link></div>
        <div className="faq-preview-grid"><details><summary>How do I install an EA?</summary><p>Follow the installation guide included with each product.</p></details><details><summary>How does license activation work?</summary><p>License terms and activation steps are listed on the product page.</p></details><details><summary>How are payments verified?</summary><p>Paid access is granted only after server-side payment verification.</p></details><details><summary>Can I request a refund?</summary><p>Refund eligibility follows the published refund policy.</p></details></div>
      </section>

      <section className="newsletter"><div><span>AXENTRALAB COMMUNITY</span><h2>Get EA releases and special offers</h2><p>Subscribe to verified product updates and marketplace announcements.</p></div><form onSubmit={(event)=>event.preventDefault()}><input type="email" required placeholder="Email address" aria-label="Email address"/><button type="submit">Subscribe</button></form></section>

      <footer className="footer" id="contact">
        <Logo/><nav><Link href="/">Home</Link><i/><Link href="/products">Products</Link><i/><Link href="/about">About Us</Link><i/><Link href="/help">Support</Link><i/><Link href="/terms">Legal</Link><i/><Link href="/contact">Contact</Link></nav>
        <div className="payments"><b>VISA</b><b className="master">●●</b><b className="paypal">PayPal</b><b className="stripe">stripe</b><b className="bank">▥ Bank<br/><small>Transfer</small></b></div>
        <div className="social"><span>▶</span><span>➤</span><span>◎</span><span>𝕏</span></div><small className="copyright">© 2026 AxentraLab. All rights reserved.</small>
      </footer>
    </main>
  );
}
