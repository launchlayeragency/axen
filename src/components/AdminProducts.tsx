"use client";

import Image from "next/image";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { ImagePlus, PackagePlus, Pencil, Trash2, X } from "lucide-react";

type AdminProduct = {
  id: string;
  name: string;
  slug: string;
  category: string;
  platform: "MT4" | "MT5" | "TradingView" | "Other";
  extra: string;
  timeframe: string;
  summary: string;
  description: string;
  price: number;
  oldPrice: number | null;
  badge: string;
  color: "gold" | "blue" | "purple" | "red";
  published: boolean;
  imageUrl: string | null;
};

type ProductForm = Omit<AdminProduct, "id" | "slug">;

const emptyForm: ProductForm = {
  name: "",
  category: "MT5 Expert Advisors",
  platform: "MT5",
  extra: "",
  timeframe: "",
  summary: "",
  description: "",
  price: 0,
  oldPrice: null,
  badge: "",
  color: "blue",
  published: false,
  imageUrl: null,
};

export function AdminProducts() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadProducts = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/admin/products", { cache: "no-store" });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(data?.error ?? "Unable to load products");
        return;
      }
      setProducts(data as AdminProduct[]);
    } catch {
      setError("Could not reach the product management service.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/products", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!response.ok) throw new Error(data?.error ?? "Unable to load products");
        return data as AdminProduct[];
      })
      .then((data) => { if (active) setProducts(data); })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Unable to load products");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function updateForm<K extends keyof ProductForm>(key: K, value: ProductForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function startEdit(product: AdminProduct) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      category: product.category,
      platform: product.platform,
      extra: product.extra,
      timeframe: product.timeframe,
      summary: product.summary,
      description: product.description,
      price: product.price,
      oldPrice: product.oldPrice,
      badge: product.badge,
      color: product.color,
      published: product.published,
      imageUrl: product.imageUrl,
    });
    setNotice("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  async function uploadImage(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setError("");
    const body = new FormData();
    body.set("image", file);
    try {
      const response = await fetch("/api/admin/media", { method: "POST", body });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(data?.error ?? "Image upload failed");
        return;
      }
      updateForm("imageUrl", data.url as string);
    } catch {
      setError("Could not reach private image storage.");
    } finally {
      setUploading(false);
    }
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const endpoint = editingId ? `/api/admin/products/${editingId}` : "/api/admin/products";
    try {
      const response = await fetch(endpoint, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(data?.error ?? "Unable to save product");
        return;
      }
      setNotice(editingId ? "Product updated." : "Product created.");
      resetForm();
      setLoading(true);
      await loadProducts();
    } catch {
      setError("Could not reach the product management service.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(product: AdminProduct) {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    setError("");
    try {
      const response = await fetch(`/api/admin/products/${product.id}`, { method: "DELETE" });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(data?.error ?? "Unable to delete product");
        return;
      }
      setNotice("Product deleted.");
      if (editingId === product.id) resetForm();
      setLoading(true);
      await loadProducts();
    } catch {
      setError("Could not reach the product management service.");
    }
  }

  return (
    <div className="admin-products-page">
      <div className="admin-products-heading">
        <div><span>ADMIN DASHBOARD / CATALOG</span><h1>Product Management</h1><p>Add, edit, publish, unpublish and remove marketplace listings.</p></div>
        <a href="#product-editor" className="admin-add-link"><PackagePlus size={16} /> Add Product</a>
      </div>
      {error && <div className="admin-alert error" role="alert">{error}</div>}
      {notice && <div className="admin-alert success" role="status">{notice}</div>}

      <section className="admin-products-list">
        <div className="admin-list-heading"><h2>Products</h2><span>{products.length} total</span></div>
        {loading ? <p className="admin-empty">Loading product catalog…</p> : products.length === 0 ? <p className="admin-empty">No products yet. Add your first product below.</p> : products.map((product) => (
          <article className="admin-product-row" key={product.id}>
            {product.imageUrl ? <Image src={product.imageUrl} alt="" width={68} height={58} unoptimized /> : <div className={`admin-product-placeholder art-${product.color}`}>{product.platform}</div>}
            <div className="admin-product-copy"><h3>{product.name}</h3><span>{product.category} · {product.platform} · ${product.price.toFixed(2)}</span></div>
            <span className={product.published ? "status-published" : "status-draft"}>{product.published ? "Published" : "Draft"}</span>
            <button type="button" className="admin-icon-action" aria-label={`Edit ${product.name}`} onClick={() => startEdit(product)}><Pencil size={15} /></button>
            <button type="button" className="admin-icon-action danger" aria-label={`Delete ${product.name}`} onClick={() => void deleteProduct(product)}><Trash2 size={15} /></button>
          </article>
        ))}
      </section>

      <form className="admin-product-form" id="product-editor" onSubmit={saveProduct}>
        <div className="admin-list-heading"><h2>{editingId ? "Edit product" : "Add a product"}</h2>{editingId && <button className="admin-cancel" type="button" onClick={resetForm}><X size={14} /> Cancel edit</button>}</div>
        <div className="admin-form-grid">
          <label>Product title<input required minLength={2} maxLength={120} value={form.name} onChange={(e) => updateForm("name", e.target.value)} placeholder="e.g. Gold Scalper Pro EA" /></label>
          <label>Category<input required maxLength={80} value={form.category} onChange={(e) => updateForm("category", e.target.value)} placeholder="e.g. MT5 Expert Advisors" /></label>
          <label>Platform<select value={form.platform} onChange={(e) => updateForm("platform", e.target.value as ProductForm["platform"])}><option>MT5</option><option>MT4</option><option>TradingView</option><option>Other</option></select></label>
          <label>Symbols / compatibility<input maxLength={120} value={form.extra} onChange={(e) => updateForm("extra", e.target.value)} placeholder="e.g. XAUUSD, Multi-Asset" /></label>
          <label>Supported timeframe<input maxLength={120} value={form.timeframe} onChange={(e) => updateForm("timeframe", e.target.value)} placeholder="e.g. M15, H1" /></label>
          <label>Price (USD)<input required type="number" min="0" max="100000" step="0.01" value={form.price} onChange={(e) => updateForm("price", Number(e.target.value))} /></label>
          <label>Previous price (optional)<input type="number" min="0" max="100000" step="0.01" value={form.oldPrice ?? ""} onChange={(e) => updateForm("oldPrice", e.target.value === "" ? null : Number(e.target.value))} /></label>
          <label>Badge<input maxLength={40} value={form.badge} onChange={(e) => updateForm("badge", e.target.value)} placeholder="e.g. New, Featured" /></label>
          <label>Card accent<select value={form.color} onChange={(e) => updateForm("color", e.target.value as ProductForm["color"])}><option value="blue">Blue</option><option value="gold">Gold</option><option value="purple">Purple</option><option value="red">Red</option></select></label>
          <label className="admin-full-width">Short description<input required minLength={5} maxLength={220} value={form.summary} onChange={(e) => updateForm("summary", e.target.value)} placeholder="Short text shown on marketplace cards" /></label>
          <label className="admin-full-width">Full description<textarea required minLength={10} maxLength={10000} rows={5} value={form.description} onChange={(e) => updateForm("description", e.target.value)} placeholder="Product details and features" /></label>
          <div className="admin-full-width image-upload-control">
            <label htmlFor="product-image">Product image (JPEG, PNG or WebP; up to 5 MB)</label>
            <div className="image-upload-row"><label className="upload-button" htmlFor="product-image"><ImagePlus size={16} />{uploading ? "Uploading…" : "Choose image"}</label><input id="product-image" type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(e) => void uploadImage(e.target.files?.[0])} />{form.imageUrl && <><span>Image uploaded</span><button type="button" className="admin-cancel" onClick={()=>updateForm("imageUrl",null)}>Remove image</button></>}</div>
          </div>
          <label className="publish-toggle"><input type="checkbox" checked={form.published} onChange={(e) => updateForm("published", e.target.checked)} /> Publish this product on the marketplace</label>
        </div>
        <button className="admin-save-button" type="submit" disabled={saving || uploading}>{saving ? "Saving…" : editingId ? "Save changes" : "Create product"}</button>
      </form>
    </div>
  );
}
