"use client";

import { useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";

export default function ContactPage() {
  const [sent,setSent] = useState(false);
  return <main className="inner-page"><AppHeader /><div className="simple-page-title"><span>SUPPORT CENTER</span><h1>How can we help?</h1></div><section className="contact-layout"><aside><h3>Contact Details</h3><p>Support hours: Sunday–Thursday, 9 AM–6 PM</p><p>Email: support@axentralab.com</p></aside>{sent?<div className="contact-success"><h2>Message received</h2><p>Your support request has been recorded.</p><button onClick={()=>setSent(false)}>Send another message</button></div>:<form onSubmit={(e)=>{e.preventDefault();setSent(true)}}><label>Name<input required/></label><label>Email<input type="email" required/></label><label>Subject<select><option>Product support</option><option>Payment support</option><option>License support</option><option>General inquiry</option></select></label><label>Message<textarea required rows={6}/></label><button type="submit">Submit Ticket</button></form>}</section><AppFooter /></main>;
}
