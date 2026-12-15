"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import styles from "./AdminSection.module.css";

export type AdminSectionKey = "categories" | "orders" | "customers" | "payments" | "licenses" | "downloads" | "coupons" | "reviews" | "support" | "settings" | "audit-logs";

type Category = { id: string; name: string; slug: string; _count: { products: number } };
type Order = {
  id: string; number: string; status: string; totalAmount: number; currency: string; createdAt: string;
  user: { name: string; email: string };
  items: Array<{ quantity: number; unitAmount: number; product: { name: string } }>;
  payments: Array<{ provider: string; status: string; amount: number; currency: string }>;
};
type Customer = {
  id: string; name: string; email: string; role: string; suspended: boolean; createdAt: string;
  _count: { orders: number; licenses: number; supportTickets: number };
};
type Payment = {
  id: string; provider: string; status: string; amount: number; currency: string; createdAt: string;
  order: { number: string; status: string; user: { name: string; email: string } };
};
type License = {
  id: string; keyLastFour: string; status: string; activationLimit: number; expiresAt: string | null; createdAt: string;
  user: { name: string; email: string }; product: { name: string };
  activations: Array<{ accountNumber: string; brokerServer: string | null; activatedAt: string }>;
};
type ProductDownload = { id: string; name: string; downloadLimit: number };
type Download = {
  id: string; userId: string; fileName: string; createdAt: string; user: { name: string; email: string } | null;
  product: { name: string } | null;
};
type Coupon = { id: string; code: string; percentOff: number | null; amountOff: number | null; expiresAt: string | null; active: boolean; createdAt: string };
type Review = {
  id: string; rating: number; content: string; verified: boolean; moderated: boolean; createdAt: string;
  user: { name: string; email: string }; product: { name: string; slug: string };
};
type SupportTicket = {
  id: string; subject: string; message: string; status: string; createdAt: string;
  user: { name: string; email: string } | null;
  messages: Array<{ id: string; content: string; senderId: string | null; createdAt: string }>;
};
type AuditLog = {
  id: string; action: string; entity: string; entityId: string | null; createdAt: string;
  actor: { name: string; email: string } | null;
};
type StoreStatus = {
  database: boolean; authentication: boolean; siteUrl: boolean; stripe: boolean; paypal: boolean; privateStorage: boolean; receipts: boolean; accountEmail: boolean; mt5Gateway: boolean;
};
type AdminData = {
  categories?: Category[];
  orders?: Order[];
  customers?: Customer[];
  payments?: Payment[];
  licenses?: License[];
  products?: ProductDownload[];
  downloads?: Download[];
  coupons?: Coupon[];
  reviews?: Review[];
  tickets?: SupportTicket[];
  logs?: AuditLog[];
  settings?: StoreStatus;
};

const sectionTitles: Record<AdminSectionKey, string> = {
  categories: "Categories",
  orders: "Orders",
  customers: "Customers",
  payments: "Payments",
  licenses: "Licenses",
  downloads: "Downloads",
  coupons: "Coupons",
  reviews: "Reviews",
  support: "Support",
  settings: "Settings",
  "audit-logs": "Audit Logs",
};

const endpointFor: Record<AdminSectionKey, string> = {
  categories: "/api/admin/categories",
  orders: "/api/admin/orders",
  customers: "/api/admin/customers",
  payments: "/api/admin/payments",
  licenses: "/api/admin/licenses",
  downloads: "/api/admin/downloads",
  coupons: "/api/admin/coupons",
  reviews: "/api/admin/reviews",
  support: "/api/admin/support/tickets",
  settings: "/api/admin/settings",
  "audit-logs": "/api/admin/audit-logs",
};

function formatMoney(amount: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount / 100);
}

function formatDate(value: string) {
  return new Date(value).toLocaleString();
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error ?? "The admin request failed");
  return data as T;
}

export function AdminSection({ section }: { section: AdminSectionKey }) {
  const [data, setData] = useState<AdminData>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [editingCategoryId, setEditingCategoryId] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [couponType, setCouponType] = useState<"percent" | "fixed">("percent");
  const [couponValue, setCouponValue] = useState("");
  const [couponExpiry, setCouponExpiry] = useState("");
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [downloadLimits, setDownloadLimits] = useState<Record<string, number>>({});

  const load = useCallback(async () => {
    setError("");
    try {
      const result = await requestJson<Record<string, unknown>>(endpointFor[section], { cache: "no-store" });
      setData(result as AdminData);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Unable to load admin data");
    } finally {
      setLoading(false);
    }
  }, [section]);

  useEffect(() => {
    let active = true;
    void requestJson<Record<string, unknown>>(endpointFor[section], { cache: "no-store" })
      .then((result) => { if (active) setData(result as AdminData); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Unable to load admin data"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [section]);

  async function mutate(url: string, method: "POST" | "PATCH" | "DELETE", body?: unknown): Promise<boolean> {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await requestJson(url, {
        method,
        ...(body === undefined ? {} : {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
      });
      setNotice("Changes saved.");
      await load();
      return true;
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Unable to save changes");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const url = editingCategoryId ? `${endpointFor.categories}/${editingCategoryId}` : endpointFor.categories;
    if (await mutate(url, editingCategoryId ? "PATCH" : "POST", { name: categoryName })) {
      setCategoryName("");
      setEditingCategoryId("");
    }
  }

  async function saveCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = Number(couponValue);
    if (!Number.isFinite(value) || value <= 0) {
      setError("Enter a discount greater than zero.");
      return;
    }
    if (await mutate(endpointFor.coupons, "POST", {
      code: couponCode,
      percentOff: couponType === "percent" ? value : null,
      amountOff: couponType === "fixed" ? Math.round(value * 100) : null,
      expiresAt: couponExpiry ? new Date(couponExpiry).toISOString() : null,
    })) {
      setCouponCode("");
      setCouponValue("");
      setCouponExpiry("");
    }
  }

  async function updateCoupon(coupon: Coupon) {
    await mutate(`${endpointFor.coupons}/${coupon.id}`, "PATCH", { active: !coupon.active });
  }

  async function moderateReview(review: Review) {
    await mutate(endpointFor.reviews, "PATCH", { reviewId: review.id, moderated: !review.moderated });
  }

  async function updateTicketStatus(ticket: SupportTicket, status: string) {
    await mutate(`${endpointFor.support}/${ticket.id}`, "PATCH", { status });
  }

  async function replyToTicket(event: FormEvent<HTMLFormElement>, ticket: SupportTicket) {
    event.preventDefault();
    const message = replies[ticket.id]?.trim();
    if (!message) return;
    await mutate(`${endpointFor.support}/${ticket.id}`, "POST", { message });
    setReplies((current) => ({ ...current, [ticket.id]: "" }));
  }

  const title = sectionTitles[section];

  return (
    <section className={styles.management}>
      <header className="admin-products-heading">
        <div><span>ADMIN DASHBOARD / MANAGEMENT</span><h1>{title}</h1><p>Live records and audited actions.</p></div>
        <button className="admin-add-link" type="button" onClick={() => void load()} disabled={loading}>Refresh</button>
      </header>
      {error && <div className="admin-alert error" role="alert">{error}</div>}
      {notice && <div className="admin-alert success" role="status">{notice}</div>}
      {loading ? <p className="admin-empty">Loading {title.toLowerCase()}…</p> : (
        <>
          {section === "categories" && <>
            <form className={`admin-product-form ${styles.form}`} onSubmit={saveCategory}>
              <h2>{editingCategoryId ? "Rename category" : "Create category"}</h2>
              <label>Category name<input required minLength={2} maxLength={80} value={categoryName} onChange={(event) => setCategoryName(event.target.value)} /></label>
              <button className="admin-save-button" type="submit" disabled={saving}>{saving ? "Saving…" : editingCategoryId ? "Save name" : "Create category"}</button>
              {editingCategoryId && <button className="admin-cancel" type="button" onClick={() => { setEditingCategoryId(""); setCategoryName(""); }}>Cancel</button>}
            </form>
            <div className={styles.list}>{(data.categories ?? []).map((category) => <article className={styles.row} key={category.id}>
              <div><b>{category.name}</b><small>/{category.slug} · {category._count.products} products</small></div>
              <button className="admin-cancel" type="button" onClick={() => { setEditingCategoryId(category.id); setCategoryName(category.name); }}>Rename</button>
              <button className="admin-cancel danger" type="button" disabled={saving || category._count.products > 0} title={category._count.products ? "Move or delete its products first" : "Delete category"} onClick={() => void mutate(`${endpointFor.categories}/${category.id}`, "DELETE")}>Delete</button>
            </article>)}</div>
          </>}

          {section === "orders" &&           <div className={styles.list}>{(data.orders ?? []).map((order) => <article className={styles.card} key={order.id}>
          <div className={styles.row}><div><b>#{order.number}</b><small>{formatDate(order.createdAt)} · {order.user.name} · {order.user.email}</small></div><strong>{formatMoney(order.totalAmount, order.currency)}</strong><span className={styles.state}>{order.status}</span></div>
            <p>{order.items.map((item) => `${item.product.name} × ${item.quantity} (${formatMoney(item.unitAmount, order.currency)} each)`).join(", ")}</p>
            <small>Payments: {order.payments.map((payment) => `${payment.provider} ${payment.status}`).join(", ") || "none"}</small>
          </article>)}</div>}

          {section === "customers" && <div className={styles.list}>{(data.customers ?? []).map((customer) => <article className={styles.row} key={customer.id}>
            <div><b>{customer.name}</b><small>{customer.email} · {customer.role} · joined {formatDate(customer.createdAt)}</small><small>{customer._count.orders} orders · {customer._count.licenses} licenses · {customer._count.supportTickets} tickets</small></div>
            <span className={styles.state}>{customer.suspended ? "Suspended" : "Active"}</span>
            <button className="admin-cancel" type="button" disabled={saving} onClick={() => void mutate(endpointFor.customers, "PATCH", { userId: customer.id, suspended: !customer.suspended })}>{customer.suspended ? "Restore" : "Suspend"}</button>
          </article>)}</div>}

          {section === "payments" && <>
            <p className={styles.note}>Payment records are read-only here. Refunds must be completed through the payment provider; the app does not yet expose provider refund actions.</p>
            <div className={styles.list}>{(data.payments ?? []).map((payment) => <article className={styles.row} key={payment.id}>
              <div><b>#{payment.order.number}</b><small>{payment.order.user.name} · {payment.order.user.email} · {formatDate(payment.createdAt)}</small></div>
              <strong>{formatMoney(payment.amount, payment.currency)}</strong><span>{payment.provider}</span><span className={styles.state}>{payment.status} / {payment.order.status}</span>
            </article>)}</div>
          </>}

          {section === "licenses" && <div className={styles.list}>{(data.licenses ?? []).map((license) => <article className={styles.card} key={license.id}>
            <div className={styles.row}><div><b>{license.product.name}</b><small>{license.user.name} · {license.user.email} · key ending {license.keyLastFour}</small></div><span className={styles.state}>{license.status}</span><span>{license.activations.length}/{license.activationLimit} active</span></div>
            <small>{license.activations.map((activation) => `${activation.accountNumber}${activation.brokerServer ? ` · ${activation.brokerServer}` : ""}`).join(", ") || "No active account bindings"}{license.expiresAt ? ` · expires ${formatDate(license.expiresAt)}` : ""}</small>
            <div className={styles.actions}>
              {license.status === "SUSPENDED" && <button className="admin-cancel" type="button" disabled={saving} onClick={() => void mutate(`${endpointFor.licenses}/${license.id}`, "PATCH", { action: "restore" })}>Restore (reset bindings)</button>}
              {!["SUSPENDED", "REVOKED", "EXPIRED"].includes(license.status) && <button className="admin-cancel" type="button" disabled={saving} onClick={() => void mutate(`${endpointFor.licenses}/${license.id}`, "PATCH", { action: "suspend" })}>Suspend</button>}
              {!["REVOKED", "EXPIRED"].includes(license.status) && <button className="admin-cancel danger" type="button" disabled={saving} onClick={() => void mutate(`${endpointFor.licenses}/${license.id}`, "PATCH", { action: "revoke" })}>Revoke</button>}
              {license.status === "ACTIVE" && <button className="admin-cancel" type="button" disabled={saving} onClick={() => void mutate(`${endpointFor.licenses}/${license.id}`, "PATCH", { action: "reset-activations" })}>Reset activations</button>}
            </div>
          </article>)}</div>}

          {section === "downloads" && <>
            <div className={styles.list}>{(data.products ?? []).map((product) => <article className={styles.row} key={product.id}>
              <div><b>{product.name}</b><small>Maximum successful downloads per customer</small></div>
              <input aria-label={`${product.name} download limit`} type="number" min={1} max={1000} value={downloadLimits[product.id] ?? product.downloadLimit} onChange={(event) => setDownloadLimits((current) => ({ ...current, [product.id]: Number(event.target.value) }))} />
              <button className="admin-cancel" type="button" disabled={saving || (downloadLimits[product.id] ?? product.downloadLimit) === product.downloadLimit} onClick={() => void mutate(endpointFor.downloads, "PATCH", { productId: product.id, downloadLimit: downloadLimits[product.id] ?? product.downloadLimit })}>Save limit</button>
            </article>)}</div>
            <h2>Recent download activity</h2>
            <div className={styles.list}>{(data.downloads ?? []).map((download) => <article className={styles.row} key={download.id}>
              <div><b>{download.product?.name ?? "Deleted product"}</b><small>{download.user?.name ?? "Unknown user"} · {download.user?.email ?? download.userId}</small></div>
              <span>{download.fileName}</span><small>{formatDate(download.createdAt)}</small>
            </article>)}</div>
          </>}

          {section === "coupons" && <>
            <form className={`admin-product-form ${styles.form}`} onSubmit={saveCoupon}>
              <h2>Create coupon</h2>
              <div className="admin-form-grid">
                <label>Code<input required minLength={3} maxLength={32} value={couponCode} onChange={(event) => setCouponCode(event.target.value.toUpperCase())} /></label>
                <label>Discount type<select value={couponType} onChange={(event) => setCouponType(event.target.value as "percent" | "fixed")}><option value="percent">Percentage</option><option value="fixed">Fixed USD amount</option></select></label>
                <label>{couponType === "percent" ? "Percent off" : "Amount off (USD)"}<input required type="number" min={couponType === "percent" ? "1" : "0.01"} step={couponType === "percent" ? "1" : "0.01"} max={couponType === "percent" ? "99" : "100000"} value={couponValue} onChange={(event) => setCouponValue(event.target.value)} /></label>
                <label>Expiry (optional)<input type="datetime-local" value={couponExpiry} onChange={(event) => setCouponExpiry(event.target.value)} /></label>
              </div>
              <button className="admin-save-button" type="submit" disabled={saving}>{saving ? "Saving…" : "Create coupon"}</button>
            </form>
            <div className={styles.list}>{(data.coupons ?? []).map((coupon) => <article className={styles.row} key={coupon.id}>
              <div><b>{coupon.code}</b><small>{coupon.percentOff !== null ? `${coupon.percentOff}% off` : formatMoney(coupon.amountOff ?? 0)} · {coupon.expiresAt ? `expires ${formatDate(coupon.expiresAt)}` : "no expiry"}</small></div>
              <span className={styles.state}>{coupon.active ? "Active" : "Inactive"}</span>
              <button className="admin-cancel" type="button" disabled={saving} onClick={() => void updateCoupon(coupon)}>{coupon.active ? "Deactivate" : "Activate"}</button>
            </article>)}</div>
          </>}

          {section === "reviews" && <div className={styles.list}>{(data.reviews ?? []).map((review) => <article className={styles.card} key={review.id}>
            <div className={styles.row}><div><b>{review.product.name} · {review.rating}/5</b><small>{review.user.name} · {review.user.email} · {formatDate(review.createdAt)}</small></div><span className={styles.state}>{review.verified ? "Verified" : "Unverified"} · {review.moderated ? "Published" : "Hidden"}</span><button className="admin-cancel" type="button" disabled={saving || !review.verified} onClick={() => void moderateReview(review)}>{review.moderated ? "Hide" : "Publish"}</button></div>
            <p>{review.content}</p>
          </article>)}</div>}

          {section === "support" && <div className={styles.list}>{(data.tickets ?? []).map((ticket) => <article className={styles.card} key={ticket.id}>
            <div className={styles.row}><div><b>{ticket.subject}</b><small>{ticket.user?.name ?? "Guest"} · {ticket.user?.email ?? "no account"} · {formatDate(ticket.createdAt)}</small></div>
              <select aria-label={`Status for ${ticket.subject}`} value={ticket.status} onChange={(event) => void updateTicketStatus(ticket, event.target.value)} disabled={saving}><option>OPEN</option><option>IN_PROGRESS</option><option>CLOSED</option></select>
            </div>
            <p>{ticket.message}</p>
            {ticket.messages.map((message) => <blockquote className={styles.message} key={message.id}>{message.content}<small>{formatDate(message.createdAt)}</small></blockquote>)}
            {ticket.status !== "CLOSED" && <form className={styles.reply} onSubmit={(event) => void replyToTicket(event, ticket)}>
              <textarea required minLength={1} maxLength={5000} value={replies[ticket.id] ?? ""} onChange={(event) => setReplies((current) => ({ ...current, [ticket.id]: event.target.value }))} placeholder="Write a reply" />
              <button className="admin-cancel" type="submit" disabled={saving}>Reply</button>
            </form>}
          </article>)}</div>}

          {section === "settings" && <>
            <p className={styles.note}>Secret values are never displayed here. Configure missing credentials in the hosting provider’s environment settings.</p>
            <div className={styles.list}>{Object.entries({
              Database: data.settings?.database,
              Authentication: data.settings?.authentication,
              "Public site URL": data.settings?.siteUrl,
              Stripe: data.settings?.stripe,
              PayPal: data.settings?.paypal,
              "Private file storage": data.settings?.privateStorage,
              "Receipt email": data.settings?.receipts,
              "Account verification and recovery email": data.settings?.accountEmail,
              "MT5 account gateway": data.settings?.mt5Gateway,
            }).map(([name, configured]) => <article className={styles.row} key={name}>
              <b>{name}</b><span className={`${styles.state} ${configured ? styles.ready : styles.missing}`}>{configured ? "Configured" : "Needs configuration"}</span>
            </article>)}</div>
          </>}

          {section === "audit-logs" && <div className={styles.list}>{(data.logs ?? []).map((log) => <article className={styles.row} key={log.id}>
            <div><b>{log.action}</b><small>{log.actor?.name ?? "System"} · {log.actor?.email ?? "system"} · {formatDate(log.createdAt)}</small></div>
            <span>{log.entity}{log.entityId ? ` · ${log.entityId}` : ""}</span>
          </article>)}</div>}
        </>
      )}
    </section>
  );
}
