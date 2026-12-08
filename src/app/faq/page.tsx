import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";

const faqs=[
["How will I receive a purchased product?","After payment verification, approved purchases appear in My Downloads with a secure, time-limited link."],
["Can I use my product on multiple accounts?","Activation limits depend on the specific product license. Check the product page or request a reset from support."],
["Do you provide installation help?","Yes. Each digital product includes installation information and our support team can assist."],
["Does past performance guarantee future results?","No. Trading software cannot guarantee returns, and trading involves significant financial risk."]
];

export default function FAQPage() {
  return <main className="inner-page"><AppHeader /><div className="simple-page-title"><span>FAQ</span><h1>Frequently Asked Questions</h1></div><section className="faq-list">{faqs.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section><AppFooter /></main>;
}
