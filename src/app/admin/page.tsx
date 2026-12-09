import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppHeader } from "@/components/AppHeader";

export default function AdminPage() {
  return <main className="inner-page"><AppHeader /><Suspense fallback={<section className="dashboard-empty admin-config-message">Loading secure admin dashboard…</section>}><AdminDashboardContent /></Suspense></main>;
}

async function AdminDashboardContent() {
  if (!process.env.DATABASE_URL) {
    return <section className="dashboard-empty admin-config-message"><h1>Admin setup required</h1><p>Configure PostgreSQL, apply migrations and promote an admin account before managing this website.</p></section>;
  }
  const session=await getSession();
  if(!session?.userId) redirect("/login");
  const user=await prisma.user.findUnique({where:{id:session.userId},select:{role:true,suspended:true}});
  if(!user||user.suspended||!["PRODUCT_MANAGER","ADMIN","SUPER_ADMIN"].includes(user.role)) redirect("/");
  const [productCount,customerCount,orderCount,licenseCount]=await Promise.all([
    prisma.product.count(),prisma.user.count({where:{role:"CUSTOMER"}}),prisma.order.count(),prisma.license.count({where:{status:"ACTIVE"}}),
  ]);
  const nav=["Overview","Products","Categories","Orders","Customers","Payments","Licenses","Downloads","Coupons","Reviews","Support","Settings","Audit Logs"];
  return <div className="dashboard-layout admin-layout"><aside className="dashboard-sidebar"><b>Administration</b>{nav.map((item,i)=><Link className={i===0?"active":""} href={i===0?"/admin":item==="Products"?"/admin/products":`/admin/${item.toLowerCase().replaceAll(" ","-")}`} key={item}>{item}</Link>)}</aside><section className="dashboard-main"><div className="dashboard-title"><div><span>ADMIN DASHBOARD</span><h1>Analytics Overview</h1></div><Link className="admin-add-link" href="/admin/products">Manage Products</Link></div><div className="dashboard-stats admin-stats"><article><span>Products<b>{productCount}</b></span></article><article><span>Orders<b>{orderCount}</b></span></article><article><span>Customers<b>{customerCount}</b></span></article><article><span>Active Licenses<b>{licenseCount}</b></span></article></div><div className="dashboard-empty"><h2>Website administration</h2><p>Manage catalog listings, orders, customers, licenses, coupons and support.</p><Link className="admin-add-link" href="/admin/products">Open Product Management</Link></div></section></div>;
}
