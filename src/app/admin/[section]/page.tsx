import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AppHeader } from "@/components/AppHeader";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export function generateStaticParams() {
  return ["products","categories","orders","customers","payments","licenses","downloads","coupons","reviews","support","settings"].map((section)=>({section}));
}

export default function AdminSection({ params }: { params:Promise<{section:string}> }) {
  return <main className="inner-page"><AppHeader /><Suspense fallback={<section className="dashboard-empty admin-config-message">Loading secure admin tools…</section>}><AdminSectionContent params={params} /></Suspense></main>;
}

async function AdminSectionContent({ params }: { params:Promise<{section:string}> }) {
  const {section}=await params;
  if (!process.env.DATABASE_URL) redirect("/admin");
  await connection();
  const session=await getSession();
  if(!session?.userId) redirect("/login");
  const user=await prisma.user.findUnique({where:{id:session.userId},select:{role:true,suspended:true}});
  if(!user||user.suspended||!["PRODUCT_MANAGER","ADMIN","SUPER_ADMIN"].includes(user.role)) redirect("/");
  const title=section.charAt(0).toUpperCase()+section.slice(1);
  const nav=["Overview","Products","Categories","Orders","Customers","Payments","Licenses","Downloads","Coupons","Reviews","Support","Settings"];
  return <div className="dashboard-layout admin-layout"><aside className="dashboard-sidebar"><b>Administration</b>{nav.map((item)=><Link className={item.toLowerCase()===section?"active":""} href={item==="Overview"?"/admin":item==="Products"?"/admin/products":`/admin/${item.toLowerCase()}`} key={item}>{item}</Link>)}</aside><section className="dashboard-main"><div className="dashboard-title"><div><span>ADMIN DASHBOARD</span><h1>{title}</h1></div><button>Add New</button></div><section className="dashboard-empty"><h2>Manage {title}</h2><p>Server-backed management tools can be connected to the PostgreSQL schema for this module.</p></section></section></div>;
}
