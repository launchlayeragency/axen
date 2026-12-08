import Link from "next/link";
import { Suspense } from "react";
import { AppHeader } from "@/components/AppHeader";

const labels=["Overview","My Purchases","Downloads","My Licenses","Orders","Payment History","Wishlist","Profile","Security","Support","Notifications","Settings"];

export function generateStaticParams() {
  return labels.filter((label)=>label!=="Overview").map((label)=>({section:label.toLowerCase().replaceAll(" ","-")}));
}

export default function DashboardSection({ params }: { params:Promise<{section:string}> }) {
  return <main className="inner-page"><AppHeader /><Suspense fallback={<section className="dashboard-empty">Loading account section…</section>}><DashboardSectionContent params={params} /></Suspense></main>;
}

async function DashboardSectionContent({ params }: { params:Promise<{section:string}> }) {
  const {section}=await params;
  const title=labels.find((label)=>label.toLowerCase().replaceAll(" ","-")===section) || "Dashboard";
  return <div className="dashboard-layout"><aside className="dashboard-sidebar"><b>Customer Area</b>{labels.map((label)=><Link className={label===title?"active":""} href={label==="Overview"?"/dashboard":`/dashboard/${label.toLowerCase().replaceAll(" ","-")}`} key={label}>{label}</Link>)}</aside><section className="dashboard-main"><div className="dashboard-title"><div><span>CUSTOMER DASHBOARD</span><h1>{title}</h1></div></div><section className="dashboard-empty"><h2>{title}</h2><p>This section is ready for account data and secure server-backed actions.</p></section></section></div>;
}
