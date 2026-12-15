"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";

export default function ForgotPasswordPage() {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setStatus(""); setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/auth/forgot-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: form.get("email") }) });
    const data = await response.json().catch(() => null);
    if (!response.ok) setError(data?.error ?? "Unable to send reset email");
    else setStatus("If that email is linked to an account, you’ll receive a reset link shortly.");
  }
  return <main className="inner-page"><AppHeader/><section className="auth-shell"><form className="auth-card" onSubmit={submit}><span>ACCOUNT RECOVERY</span><h1>Forgot password</h1>{error&&<p role="alert">{error}</p>}{status&&<p role="status">{status}</p>}<label>Email address<input name="email" type="email" required/></label><button type="submit">Send reset link</button><p><Link href="/login">Back to login</Link></p></form></section></main>;
}
