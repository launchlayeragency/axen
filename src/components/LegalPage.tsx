import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
export function LegalPage({title,intro}:{title:string;intro:string}){return <main className="inner-page"><AppHeader/><div className="simple-page-title"><span>LEGAL</span><h1>{title}</h1></div><section className="content-card"><p>{intro}</p></section><AppFooter/></main>}
