import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";

export default function DocumentationPage(){return <main className="inner-page"><AppHeader/><div className="simple-page-title"><span>DOCUMENTATION</span><h1>Installation &amp; Setup Guides</h1></div><section className="resource-grid"><Link href="/help"><b>MT5 EA Installation</b><p>Upload, configure and start an Expert Advisor in MetaTrader 5.</p></Link><Link href="/help"><b>MT4 EA Installation</b><p>Install an Expert Advisor and verify account settings in MT4.</p></Link><Link href="/help"><b>TradingView Installation</b><p>Add supported indicators and strategies to TradingView charts.</p></Link><Link href="/dashboard/licenses"><b>License Activation</b><p>Review account binding, status and activation instructions.</p></Link></section><AppFooter/></main>}
