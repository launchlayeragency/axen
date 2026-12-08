import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";

export default function AboutPage() {
  return <main className="inner-page"><AppHeader /><div className="simple-page-title"><span>ABOUT AXENTRALAB</span><h1>Technology built for disciplined trading</h1></div><section className="content-card"><p>AXENTRALAB is a premium marketplace for trading software, Expert Advisors, indicators, strategies and educational products.</p><div className="content-grid"><article><h3>Our Mission</h3><p>Give traders clear, reliable tools and transparent product information.</p></article><article><h3>Our Standard</h3><p>We prioritize secure delivery, accountable support and maintainable software.</p></article><article><h3>Our Community</h3><p>We serve traders who want to automate thoughtfully and continue learning.</p></article></div></section><AppFooter /></main>;
}
