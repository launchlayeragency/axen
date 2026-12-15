"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Search, SlidersHorizontal } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";

type MarketplaceProduct = {
  id?: string;
  name: string;
  slug: string;
  category: string;
  platform: string;
  extra: string;
  price: number;
  oldPrice: number | null;
  badge: string;
  color: string;
  copy: string;
  imageUrl: string | null;
  rating: number | null;
  reviewCount: number;
};

export default function MarketplacePage() {
  const [products,setProducts] = useState<MarketplaceProduct[]>([]);
  const searchParams=useSearchParams();
  const [query,setQuery] = useState(searchParams.get("q")??"");
  const [category,setCategory] = useState(searchParams.get("category")??"All Products");
  const [platform,setPlatform] = useState(searchParams.get("platform")??"All Platforms");
  const [priceRange,setPriceRange] = useState("All prices");
  const [minimumRating,setMinimumRating] = useState("All ratings");
  const [sort,setSort] = useState("Featured");
  const [loadError,setLoadError] = useState("");
  const requestedCategory = searchParams.get("category");
  const categories = useMemo(() => [
    "All Products",
    ...new Set([
      "Gold Trading Bots",
      "Forex Trading Bots",
      "Scalping Bots",
      "Trend Following Bots",
      "Breakout Bots",
      "Multi-Strategy Bots",
      ...products.map((product) => product.category),
      ...(requestedCategory ? [requestedCategory] : []),
    ]),
  ], [products, requestedCategory]);

  useEffect(()=>{
    let active=true;
    const timer=setTimeout(()=>{
      setLoadError("");
      fetch(`/api/products${query.trim()?`?q=${encodeURIComponent(query.trim())}`:""}`).then(async(response)=>{
        const data=await response.json().catch(()=>null);
        if(!response.ok) throw new Error(data?.error??"Unable to load marketplace listings");
        return data as MarketplaceProduct[];
      }).then((items)=>{if(active)setProducts(items)}).catch((cause:unknown)=>{
        if(active){setProducts([]);setLoadError(cause instanceof Error?cause.message:"The live product catalog is temporarily unavailable.")}
      });
    },250);
    return ()=>{active=false;clearTimeout(timer)};
  },[query]);
  const filtered = useMemo(()=>{
    const result=products.filter((p)=>
    (category==="All Products" || p.category===category) &&
    (platform==="All Platforms" || p.platform===platform) &&
    (minimumRating==="All ratings" || (p.rating!==null && p.rating>=Number(minimumRating))) &&
    (priceRange==="All prices" || (priceRange==="Under $25" && p.price<25) || (priceRange==="$25 – $50" && p.price>=25 && p.price<=50) || (priceRange==="$50+" && p.price>50))
    );
    if(sort==="Newest") result.reverse();
    if(sort==="Price: Low to High") result.sort((a,b)=>a.price-b.price);
    if(sort==="Price: High to Low") result.sort((a,b)=>b.price-a.price);
    return result;
  },[products,category,platform,minimumRating,priceRange,sort]);

  return (
    <main className="inner-page">
      <AppHeader />
      <div className="page-hero"><div><span>AXENTRALAB SOFTWARE MARKETPLACE</span><h1>Discover Trading Products</h1><p>Compare compatible trading software and tools, then purchase securely for private download.</p></div></div>
      <div className="marketplace-layout">
        <aside className="filter-panel">
          <div className="filter-title"><SlidersHorizontal size={16}/> Filters</div>
          <label>Category<select value={category} onChange={(e)=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
          <label>Platform<select value={platform} onChange={(e)=>setPlatform(e.target.value)}><option>All Platforms</option><option>MT5</option><option>MT4</option><option>TradingView</option></select></label>
          <label>Price Range<select value={priceRange} onChange={(e)=>setPriceRange(e.target.value)}><option>All prices</option><option>Under $25</option><option>$25 – $50</option><option>$50+</option></select></label>
          <label>Minimum Rating<select value={minimumRating} onChange={(e)=>setMinimumRating(e.target.value)}><option value="All ratings">All ratings</option><option value="4">4 stars &amp; up</option><option value="4.5">4.5 stars &amp; up</option></select></label>
        </aside>
        <section className="catalog">
          <div className="catalog-toolbar"><label><Search size={16}/><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Search products"/></label><span>{filtered.length} products</span><select aria-label="Sort trading products" value={sort} onChange={(e)=>setSort(e.target.value)}><option>Featured</option><option>Newest</option><option>Price: Low to High</option><option>Price: High to Low</option></select></div>
          {loadError&&<p role="alert" className="marketplace-error">{loadError}</p>}
          <div className="catalog-grid">
            {filtered.map((product)=><article className="catalog-card" key={product.slug}>
              <div className={`catalog-art art-${product.color}`} style={product.imageUrl?{backgroundImage:`url("${product.imageUrl}")`,backgroundSize:"cover",backgroundPosition:"center"}:undefined}><span>{product.badge}</span>{!product.imageUrl&&<b>{product.name.includes("Indicator")?"FVG":product.name.includes("Gold")?"GOLD":product.name.includes("ORB")?"ORB":"EA"}</b>}</div>
              <div className="catalog-card-body"><span className="catalog-category">{product.category}</span><h3>{product.name}</h3><p>{product.copy}</p><div className="catalog-tags"><span>{product.platform}</span><span>{product.extra}</span></div><div className="catalog-rating"><span>{product.rating===null?"No published rating":`${product.rating.toFixed(1)} / 5 · ${product.reviewCount} reviews`}</span></div><div className="catalog-price"><strong>${product.price.toFixed(2)}</strong>{product.oldPrice!==null&&<del>${product.oldPrice.toFixed(2)}</del>}<Link href={`/products/${product.slug}`}>View Details</Link></div></div>
            </article>)}
            {filtered.length===0&&!loadError&&<p className="admin-empty">No products match your filters.</p>}
          </div>
        </section>
      </div>
      <AppFooter />
    </main>
  );
}
