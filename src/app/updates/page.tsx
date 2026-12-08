import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
export default function UpdatesPage(){return <main className="inner-page"><AppHeader/><div className="simple-page-title"><span>PRODUCT UPDATES</span><h1>Versions and Releases</h1></div><section className="resource-grid"><article><b>Release history</b><p>No published product release notes yet.</p></article><article><b>Purchased updates</b><p>Purchasers can review available updates from <Link href="/dashboard/downloads">My Downloads</Link>.</p></article></section><AppFooter/></main>}
