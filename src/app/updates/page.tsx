import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
export default function UpdatesPage(){return <main className="inner-page"><AppHeader/><div className="simple-page-title"><span>PLATFORM UPDATES</span><h1>Product and Platform Releases</h1></div><section className="resource-grid"><article><b>Release history</b><p>No published platform release notes yet.</p></article><article><b>Product updates</b><p>Customers can review purchased products, licenses and order history from <Link href="/dashboard">the dashboard</Link>.</p></article></section><AppFooter/></main>}
