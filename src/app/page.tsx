"use client";

import { FormEvent, useEffect, useState } from "react";
import { motion } from "motion/react";
import Link from "next/link";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import {
  ArrowRight, BarChart3, Bolt,   ChevronDown,
  Headphones, Menu, Search, ShieldCheck, ShoppingCart, Star, UserRound,
  X, Zap, RefreshCw, Gem, Gift, GraduationCap, Wrench, Activity,
} from "lucide-react";

type HomeProduct = {
  id?: string;
  name: string;
  slug: string;
  platform: string;
  extra: string;
  price: number;
  oldPrice: number | null;
  badge: string;
  color: string;
  copy: string;
  rating: number | null;
  reviewCount: number;
};
type HomeReview = { id: string; name: string; rating: number; content: string; productName: string; productSlug: string };

const categories = [
  { label:"Gold Trading Bots", icon:Activity },
  { label:"Forex Trading Bots", icon:BarChart3 },
  { label:"Scalping Bots", icon:Zap },
  { label:"Trend Following Bots", icon:Activity },
  { label:"Breakout Bots", icon:Wrench },
  { label:"Multi-Strategy Bots", icon:GraduationCap },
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
  const [cartCount,setCartCount] = useState<number|null>(null);
  const [newsletterEmail,setNewsletterEmail] = useState("");
  const [newsletterStatus,setNewsletterStatus] = useState("");
  const [newsletterError,setNewsletterError] = useState("");
  const [homeProducts,setHomeProducts] = useState<HomeProduct[]>([]);
  const [productError,setProductError] = useState("");
  const [homeReviews,setHomeReviews] = useState<HomeReview[]>([]);
  const { user: account, loaded: accountLoaded, error: accountError, logoutError, signOut } = useCurrentUser();
  const isAdmin = account && ["PRODUCT_MANAGER", "ADMIN", "SUPER_ADMIN"].includes(account.role);

  useEffect(()=>{
    let active=true;
    fetch("/api/cart").then(async(response)=>{
      if(response.status===401)return {items:[]};
      if(!response.ok)throw new Error("Unable to load cart count");
      return response.json() as Promise<{items:Array<{quantity:number}>}>;
    }).then((cart)=>{if(active)setCartCount(cart.items.reduce((count,item)=>count+item.quantity,0))}).catch((error:unknown)=>{
      if(active)console.error("Cart count request failed",error);
    });
    return ()=>{active=false};
  },[]);

  useEffect(()=>{
    let active=true;
    fetch("/api/reviews").then(async(response)=>{
      const data=await response.json().catch(()=>null);
      if(!response.ok)throw new Error(data?.error??"Unable to load reviews");
      return data.reviews as HomeReview[];
    }).then((items)=>{if(active)setHomeReviews(items)}).catch((cause:unknown)=>{
      if(active)console.error("Published reviews could not be loaded",cause);
    });
    return ()=>{active=false};
  },[]);

  useEffect(()=>{
    let active=true;
    fetch("/api/products").then(async(response)=>{
      const data=await response.json().catch(()=>null);
      if(!response.ok)throw new Error(data?.error??"Unable to load marketplace products");
      return data as HomeProduct[];
    }).then((items)=>{if(active)setHomeProducts(items)}).catch((cause:unknown)=>{
      if(active)setProductError(cause instanceof Error?cause.message:"Unable to load marketplace products");
    });
    return ()=>{active=false};
  },[]);

  async function subscribe(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setNewsletterStatus("");setNewsletterError("");
    try {
      const response=await fetch("/api/newsletter",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:newsletterEmail})});
      const data=await response.json().catch(()=>null);
      if(!response.ok)throw new Error(data?.error??"Unable to subscribe right now");
      setNewsletterStatus("You are subscribed to product updates.");
      setNewsletterEmail("");
    } catch(cause:unknown) {
      setNewsletterError(cause instanceof Error?cause.message:"Unable to subscribe right now");
    }
  }

  return (
    <main className="site-shell">
      <div className="announcement">
        <span>Explore verified trading products for MetaTrader and TradingView.</span>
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
            {account&&<div className="mobile-account-links"><Link href="/dashboard">My account</Link>{isAdmin&&<Link href="/admin">Admin panel</Link>}<button type="button" onClick={()=>void signOut()}>Sign out</button></div>}
          </nav>
          <div className="nav-actions">
            <button className="icon-button" aria-label="Search" onClick={()=>setSearchOpen(!searchOpen)}><Search size={16}/></button>
            {searchOpen && <form className="search-pop" action="/marketplace"><input name="q" autoFocus aria-label="Search products" placeholder="Search products..."/></form>}
            <Link className="cart-button" href="/cart" aria-label="Shopping cart"><ShoppingCart size={17}/>{cartCount!==null&&<span>{cartCount}</span>}</Link>
            {accountLoaded&&account?<><Link className="login-button" href="/dashboard"><UserRound size={15}/> My Account</Link>{isAdmin&&<Link className="login-button" href="/admin">Admin</Link>}<button className="login-button" type="button" onClick={()=>void signOut()}>Sign out</button></>:accountLoaded&&!accountError?<Link className="login-button" href="/login"><UserRound size={15}/> Login / Register</Link>:null}
            {(accountError||logoutError)&&<span role="alert">{accountError||logoutError}</span>}
            <button className="menu-button" aria-label="Toggle menu" onClick={()=>setMenuOpen(!menuOpen)}>{menuOpen?<X/>:<Menu/>}</button>
          </div>
        </div>
      </header>

      <section className="hero">
        <div className="market-grid" aria-hidden="true"/>
        <div className="hero-inner">
          <motion.div className="hero-copy" initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} transition={{duration:.65}}>
            <h1>Trading Tools.<br/><span>Built for Your Workflow.</span></h1>
            <p>Explore trading software, Expert Advisors and indicators for compatible platforms,<br className="desktop-break"/> with secure checkout, private downloads and license management.</p>
            <div className="hero-buttons">
              <Link className="primary-button" href="/products"><Zap size={15} fill="currentColor"/> Explore Products <ArrowRight size={15}/></Link>
              <Link className="secondary-button" href="/dashboard"><BarChart3 size={16}/> Open Customer Dashboard</Link>
            </div>
            <div className="trust-row">
              <span><ShieldCheck size={21}/><small><b>Secure</b><br/>Account Access</small></span>
              <span><Bolt size={21} fill="currentColor"/><small><b>Private</b><br/>File Delivery</small></span>
              <span><Headphones size={21}/><small><b>Professional</b><br/>Support</small></span>
              <span><Star size={20} fill="currentColor"/><small><b>Clear</b><br/>Product Details</small></span>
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
        <article><strong>Private Files</strong><span>Secure Product Delivery</span></article>
        <article><strong>MT4 / MT5</strong><span>Product Compatibility</span></article>
        <article><strong>Verified</strong><span>Server-side Payments</span></article>
        <article><strong>License</strong><span>Account Management</span></article>
      </section>

      <section className="featured" id="products">
        <div className="section-heading"><div><h2>Featured Trading Products</h2><p>Trading software and tools for compatible platforms</p></div><Link href="/products" className="outline-button">View All Products <ArrowRight size={14}/></Link></div>
        {productError&&<p role="alert">{productError}</p>}
        <div className="product-grid">
          {homeProducts.slice(0,4).map((product)=>(
            <motion.article className="product-card" key={product.slug} whileHover={{y:-5}} transition={{duration:.2}}>
              <span className={`product-badge badge-${product.color}`}>{product.badge}</span><ProductArt color={product.color}/>
              <div className="product-info">
                <h3>{product.name}</h3><p>{product.copy}</p>
                <div className="tags"><span>{product.platform}</span><span>{product.extra}</span></div>
                <div className="rating"><small>{product.rating===null?"No published rating":`${product.rating.toFixed(1)} / 5 · ${product.reviewCount} reviews`}</small></div>
                <div className="price-row"><strong>${product.price.toFixed(2)}</strong>{product.oldPrice!==null&&<del>${product.oldPrice.toFixed(2)}</del>}<Link href={`/products/${product.slug}`}>View product <ArrowRight size={10}/></Link></div>
              </div>
            </motion.article>
          ))}
          {!productError&&homeProducts.length===0&&<p>No products are currently published.</p>}
        </div>
      </section>

      <section className="categories" id="solutions">
        {categories.map((category)=>{const Icon=category.icon;const href=category.special?"/products":`/products?category=${encodeURIComponent(category.label)}`;return <Link href={href} className={category.special?"category special":"category"} key={category.label}><Icon size={23}/><span>{category.label}</span>{category.special&&<Gift className="gift-icon" size={32}/>}</Link>})}
      </section>

      <section className="home-section best-sellers">
        <div className="section-heading"><div><h2>Explore Trading Software</h2><p>Compare products, platform compatibility and pricing</p></div><Link href="/products" className="outline-button">Explore Marketplace <ArrowRight size={14}/></Link></div>
        <div className="mini-product-row">{homeProducts.slice(0,3).map((product)=><article className="mini-product" key={product.slug}><span>{product.badge}</span><h3>{product.name}</h3><p>{product.platform} · {product.extra}</p><strong>${product.price.toFixed(2)}</strong><Link href={`/products/${product.slug}`}>View Product</Link></article>)}</div>
      </section>

      <section className="home-section new-arrivals">
        <div className="section-heading"><div><h2>New Products</h2><p>Recently released trading software and updates</p></div><Link href="/updates" className="outline-button">View Updates <ArrowRight size={14}/></Link></div>
        <div className="mini-product-row">{homeProducts.slice(0,3).map((product)=><article className="mini-product" key={product.slug}><span>Recently added</span><h3>{product.name}</h3><p>{product.platform} · {product.extra}</p><strong>${product.price.toFixed(2)}</strong><Link href={`/products/${product.slug}`}>View Product</Link></article>)}</div>
      </section>

      <section className="home-section comparison-section">
        <div className="section-heading"><div><h2>Compare Trading Products</h2><p>Review platform compatibility, included license and pricing</p></div></div>
        <div className="comparison-table"><div className="comparison-head"><b>Product</b><b>Platform</b><b>Compatibility</b><b>License</b><b>Price</b></div>{homeProducts.slice(0,3).map((product)=><div key={product.slug}><span>{product.name}</span><span>{product.platform}</span><span>{product.extra}</span><span>Included</span><strong>${product.price.toFixed(2)}</strong></div>)}</div>
      </section>

      <section className="proof-strip"><article className="why"><h3>Why Choose AXENTRALAB?</h3><div className="benefits"><span><ShieldCheck/><b>Secure Accounts</b></span><span><Gem/><b>Verified Payments</b></span><span><Zap/><b>Private Downloads</b></span><span><RefreshCw/><b>License Management</b></span><span><Headphones/><b>Professional Support</b></span></div></article></section>

      <section className="home-section how-it-works">
        <div className="section-heading"><div><h2>How It Works</h2><p>From choosing a product to secure download and license activation</p></div></div>
        <div className="steps-row">{[["1","Choose a Product"],["2","Complete Secure Payment"],["3","Download Your Files"],["4","Activate Your License"],["5","Follow Product Setup Guide"]].map(([number,label])=><article key={number}><strong>{number}</strong><span>{label}</span></article>)}</div>
      </section>

      <section className="home-section performance-showcase">
        <div className="section-heading"><div><h2>Backtest &amp; Performance Showcase</h2><p>Verified reports appear only when a publisher provides them</p></div></div>
        <div className="performance-empty"><BarChart3 size={34}/><div><h3>No public performance report published</h3><p>Past performance does not guarantee future results. Trading involves significant financial risk.</p></div></div>
      </section>

      <section className="home-section customer-reviews">
        <div className="section-heading"><div><h2>Customer Reviews</h2><p>Reviews from verified purchases</p></div></div>
        <div className="reviews-empty">{homeReviews.length?homeReviews.map((review)=><article key={review.id}><b>{review.rating}/5 · {review.name}</b><p>{review.content}</p><Link href={`/products/${review.productSlug}`}>{review.productName}</Link></article>):"No published verified customer reviews yet."}</div>
      </section>

      <section className="home-section faq-preview">
        <div className="section-heading"><div><h2>Frequently Asked Questions</h2><p>Purchases, downloads, licenses and support</p></div><Link href="/help" className="outline-button">Open Help Center <ArrowRight size={14}/></Link></div>
        <div className="faq-preview-grid"><details><summary>Do I receive EA files?</summary><p>Products with downloadable files provide private download access after payment is confirmed. License details are available in your account.</p></details><details><summary>How do I connect MetaTrader 5?</summary><p>Use the Trading Accounts area when the MT5 integration is configured for the service.</p></details><details><summary>How are payments verified?</summary><p>Paid access is granted only after server-side payment verification.</p></details><details><summary>Where can I get product setup help?</summary><p>Review the product documentation or contact support from your account.</p></details></div>
      </section>

      <section className="newsletter"><div><span>AXENTRALAB COMMUNITY</span><h2>Get bot releases and platform updates</h2><p>Subscribe to managed strategy announcements and trading platform news.</p></div><form onSubmit={subscribe}><input type="email" required value={newsletterEmail} onChange={(event)=>setNewsletterEmail(event.target.value)} placeholder="Email address" aria-label="Email address"/><button type="submit">Subscribe</button>{(newsletterStatus||newsletterError)&&<p role={newsletterError?"alert":"status"}>{newsletterError||newsletterStatus}</p>}</form></section>

      <footer className="footer" id="contact">
        <Logo/><nav><Link href="/">Home</Link><i/><Link href="/products">Products</Link><i/><Link href="/about">About Us</Link><i/><Link href="/help">Support</Link><i/><Link href="/terms">Legal</Link><i/><Link href="/contact">Contact</Link></nav>
        <div className="payments"><b>VISA</b><b className="master">●●</b><b className="paypal">PayPal</b><b className="stripe">stripe</b><b className="bank">▥ Bank<br/><small>Transfer</small></b></div>
        <div className="social"><span>▶</span><span>➤</span><span>◎</span><span>𝕏</span></div><small className="copyright">© 2026 AxentraLab. All rights reserved.</small>
      </footer>
    </main>
  );
}
