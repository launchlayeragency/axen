"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, SlidersHorizontal } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { products as demoProducts } from "@/lib/products";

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
};

export default function MarketplacePage() {
  const [products,setProducts] = useState<MarketplaceProduct[]>(demoProducts.map((product)=>({
    ...product,
    imageUrl:null,
  })));
  const [query,setQuery] = useState("");
  const [category,setCategory] = useState("All Products");
  const [platform,setPlatform] = useState("All Platforms");
  const [priceRange,setPriceRange] = useState("All prices");
  const [sort,setSort] = useState("Featured");
  const [loadError,setLoadError] = useState("");
  const categories = ["All Products","MT5 Expert Advisors","MT4 Expert Advisors","MT5 Indicators","TradingView Indicators","TradingView Strategies","Trading Tools","Educational Products"];
  useEffect(()=>{
    let active=true;
    fetch("/api/products").then(async(response)=>{
      if(!response.ok) throw new Error("Unable to load marketplace listings");
      return response.json() as Promise<MarketplaceProduct[]>;
    }).then((items)=>{if(active)setProducts(items)}).catch(()=>{if(active){setProducts([]);setLoadError("The live product catalog is temporarily unavailable.")}});
    return ()=>{active=false};
  },[]);
  const filtered = useMemo(()=>{
    const result=products.filter((p)=>
    (!query || p.name.toLowerCase().includes(query.toLowerCase())) &&
    (category==="All Products" || p.category===category) &&
    (platform==="All Platforms" || p.platform===platform) &&
    (priceRange==="All prices" || (priceRange==="Under $25" && p.price<25) || (priceRange==="$25 – $50" && p.price>=25 && p.price<=50) || (priceRange==="$50+" && p.price>50))
    );
    if(sort==="Newest") result.reverse();
    if(sort==="Price: Low to High") result.sort((a,b)=>a.price-b.price);
    if(sort==="Price: High to Low") result.sort((a,b)=>b.price-a.price);
    return result;
  },[products,query,category,platform,priceRange,sort]);

  return (
    <main className="inner-page">
      <AppHeader />
      <div className="page-hero"><div><span>AXENTRALAB MARKETPLACE</span><h1>Discover Trading Tools</h1><p>Premium software designed for modern traders.</p></div></div>
      <div className="marketplace-layout">
        <aside className="filter-panel">
          <div className="filter-title"><SlidersHorizontal size={16}/> Filters</div>
          <label>Category<select value={category} onChange={(e)=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
          <label>Platform<select value={platform} onChange={(e)=>setPlatform(e.target.value)}><option>All Platforms</option><option>MT5</option><option>MT4</option><option>TradingView</option></select></label>
          <label>Price Range<select value={priceRange} onChange={(e)=>setPriceRange(e.target.value)}><option>All prices</option><option>Under $25</option><option>$25 – $50</option><option>$50+</option></select></label>
          <label>Minimum Rating<select><option>All ratings</option><option>4 stars & up</option><option>4.5 stars & up</option></select></label>
        </aside>
        <section className="catalog">
          <div className="catalog-toolbar"><label><Search size={16}/><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Search products"/></label><span>{filtered.length} products</span><select aria-label="Sort products" value={sort} onChange={(e)=>setSort(e.target.value)}><option>Featured</option><option>Newest</option><option>Price: Low to High</option><option>Price: High to Low</option></select></div>
          {loadError&&<p role="alert" className="marketplace-error">{loadError}</p>}
          <div className="catalog-grid">
            {filtered.map((product)=><article className="catalog-card" key={product.slug}>
              <div className={`catalog-art art-${product.color}`} style={product.imageUrl?{backgroundImage:`url("${product.imageUrl}")`,backgroundSize:"cover",backgroundPosition:"center"}:undefined}><span>{product.badge}</span>{!product.imageUrl&&<b>{product.name.includes("Indicator")?"FVG":product.name.includes("Gold")?"GOLD":product.name.includes("ORB")?"ORB":"EA"}</b>}</div>
              <div className="catalog-card-body"><span className="catalog-category">{product.category}</span><h3>{product.name}</h3><p>{product.copy}</p><div className="catalog-tags"><span>{product.platform}</span><span>{product.extra}</span></div><div className="catalog-rating"><span>No published rating</span></div><div className="catalog-price"><strong>${product.price.toFixed(2)}</strong>{product.oldPrice!==null&&<del>${product.oldPrice.toFixed(2)}</del>}<Link href={`/products/${product.slug}`}>View Details</Link></div></div>
            </article>)}
            {filtered.length===0&&!loadError&&<p className="admin-empty">No products match your filters.</p>}
          </div>
        </section>
      </div>
      <AppFooter />
    </main>
  );
}
