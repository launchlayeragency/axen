import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AppHeader } from "@/components/AppHeader";
import { AdminSection as AdminSectionView, type AdminSectionKey } from "@/components/AdminSection";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const adminSections: AdminSectionKey[] = [
  "categories", "orders", "customers", "payments", "licenses", "downloads", "coupons",
  "reviews", "support", "settings", "audit-logs",
];

export function generateStaticParams() {
  return ["products", ...adminSections].map((section)=>({section}));
}

function isAdminSection(section: string): section is AdminSectionKey {
  return adminSections.some((candidate) => candidate === section);
}

export default function AdminSection({ params }: { params:Promise<{section:string}> }) {
  return <main className="inner-page"><AppHeader /><Suspense fallback={<section className="dashboard-empty admin-config-message">Loading secure admin tools…</section>}><AdminSectionContent params={params} /></Suspense></main>;
}

async function AdminSectionContent({ params }: { params:Promise<{section:string}> }) {
  const {section}=await params;
  if (section === "products") redirect("/admin/products");
  if (!isAdminSection(section)) redirect("/admin");
  if (!process.env.DATABASE_URL) redirect("/admin");
  await connection();
  const session=await getSession();
  if(!session?.userId) redirect("/login");
  const user=await prisma.user.findUnique({where:{id:session.userId},select:{role:true,suspended:true}});
  if(!user||user.suspended||!["PRODUCT_MANAGER","ADMIN","SUPER_ADMIN"].includes(user.role)) redirect("/");
  const nav=[["Overview","/admin"],["Products","/admin/products"],["Categories","/admin/categories"],["Orders","/admin/orders"],["Customers","/admin/customers"],["Payments","/admin/payments"],["Licenses","/admin/licenses"],["Downloads","/admin/downloads"],["Coupons","/admin/coupons"],["Reviews","/admin/reviews"],["Support","/admin/support"],["Settings","/admin/settings"],["Audit Logs","/admin/audit-logs"]];
  return <div className="dashboard-layout admin-layout"><aside className="dashboard-sidebar"><b>Administration</b>{nav.map(([label,href])=><Link className={href===`/admin/${section}`?"active":""} href={href} key={label}>{label}</Link>)}</aside><section className="dashboard-main"><AdminSectionView key={section} section={section}/></section></div>;
}
