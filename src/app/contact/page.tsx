"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";

export default function ContactPage() {
  const [sent,setSent] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setError("");setBusy(true);
    const form=new FormData(event.currentTarget);
    try {
      const response=await fetch("/api/support/tickets",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({subject:form.get("subject"),message:form.get("message")})});
      const data=await response.json().catch(()=>null);
      if(!response.ok)throw new Error(data?.error??"Unable to submit support ticket");
      setSent(true);
    } catch(cause:unknown) {
      setError(cause instanceof Error?cause.message:"Unable to submit support ticket");
    } finally {setBusy(false)}
  }

  return <main className="inner-page"><AppHeader /><div className="simple-page-title"><span>SUPPORT CENTER</span><h1>How can we help?</h1></div><section className="contact-layout"><aside><h3>Contact Details</h3><p>Support hours: Sunday–Thursday, 9 AM–6 PM</p><p>Email: support@axentralab.com</p></aside>{sent?<div className="contact-success"><h2>Message received</h2><p>Your support ticket has been recorded.</p><button onClick={()=>setSent(false)}>Send another message</button></div>:<form onSubmit={submit}>{error&&<p role="alert">{error}{error==="Authentication required"&&<> — <Link href="/login">Sign in</Link></>}</p>}<label>Subject<select name="subject"><option>Product support</option><option>Payment support</option><option>License support</option><option>General inquiry</option></select></label><label>Message<textarea name="message" required minLength={10} maxLength={5000} rows={6}/></label><button type="submit" disabled={busy}>{busy?"Submitting…":"Submit Ticket"}</button></form>}</section><AppFooter /></main>;
}
