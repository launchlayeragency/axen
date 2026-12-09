import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Download, KeyRound, PackageCheck, ShoppingBag } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";

export const instant = false;

export default async function DashboardPage() {
  if (!process.env.DATABASE_URL) {
    return <main className="inner-page"><AppHeader /><section className="dashboard-empty"><h1>Account services unavailable</h1><p>Database connection is not configured.</p></section></main>;
  }
  const session = await getSession();
  if (!session?.userId) redirect("/login?next=%2Fdashboard");
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, suspended: true },
  });
  if (!user || user.suspended) redirect("/login?next=%2Fdashboard");

  const [purchaseCount, activeLicenseCount, downloadCount, orders, licenses] = await Promise.all([
    prisma.order.count({ where: { userId: user.id, status: "PAID" } }),
    prisma.license.count({ where: { userId: user.id, status: "ACTIVE" } }),
    prisma.downloadLog.count({ where: { userId: user.id } }),
    prisma.order.findMany({
      where: { userId: user.id },
      include: { items: { include: { product: { select: { id: true, name: true } } } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.license.findMany({
      where: { userId: user.id },
      include: { product: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);
  const sections=["Overview","My Purchases","Downloads","My Licenses","Orders","Wishlist","Support","Settings"];
  const paidProducts = new Map(orders.filter((order)=>order.status==="PAID").flatMap((order)=>order.items.map((item)=>[item.product.id,item.product.name] as const)));
  return <main className="inner-page"><AppHeader /><div className="dashboard-layout"><aside className="dashboard-sidebar"><b>Customer Area</b>{sections.map((section,i)=><Link className={i===0?"active":""} href={i===0?"/dashboard":`/dashboard/${section.toLowerCase().replaceAll(" ","-")}`} key={section}>{section}</Link>)}</aside><section className="dashboard-main"><div className="dashboard-title"><div><span>CUSTOMER DASHBOARD</span><h1>Welcome back, {user.name}</h1></div><Link href="/dashboard/profile">Profile Settings</Link></div><div className="dashboard-stats"><article><ShoppingBag/><span>Total Purchases<b>{purchaseCount}</b></span></article><article><KeyRound/><span>Active Licenses<b>{activeLicenseCount}</b></span></article><article><Download/><span>Downloads Used<b>{downloadCount}</b></span></article><article><PackageCheck/><span>Recent Orders<b>{orders.length}</b></span></article></div><div className="dashboard-panels"><article><h2>Recent Orders</h2>{orders.length?orders.map((order)=><div className="data-row" key={order.id}><b>#{order.number}</b><span>{order.items.map((item)=>`${item.product.name} × ${item.quantity}`).join(", ")}</span><strong>${(order.totalAmount/100).toFixed(2)}</strong><em>{order.status}</em></div>):<p>No orders yet. <Link href="/marketplace">Browse the marketplace</Link></p>}</article><article><h2>Available Downloads</h2>{Array.from(paidProducts,([productId,name])=> <div className="download-row" key={productId}><span>{name}</span><a href={`/api/downloads/${encodeURIComponent(productId)}`}>Download</a></div>)}{paidProducts.size===0&&<p>No paid downloads are available yet.</p>}</article></div><article className="dashboard-empty"><h2>Your licenses</h2>{licenses.length?licenses.map((license)=><p key={license.id}>{license.product.name} · {license.status} · ending {license.keyLastFour}</p>):<p>Licenses are issued after a verified payment.</p>}</article></section></div></main>;
}
