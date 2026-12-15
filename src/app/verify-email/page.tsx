"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";

export default function VerifyEmailPage() {
  const [status, setStatus] = useState("Verifying...");
  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) {
      queueMicrotask(() => setStatus("This verification link is invalid."));
      return;
    }
    fetch("/api/auth/verify-email", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) })
      .then(async (response) => { const data = await response.json().catch(() => null); setStatus(response.ok ? "Email verified successfully." : data?.error ?? "Unable to verify email."); })
      .catch(() => setStatus("Unable to verify email."));
  }, []);
  return <main className="inner-page"><AppHeader/><section className="auth-shell"><div className="auth-card"><span>ACCOUNT SECURITY</span><h1>Email verification</h1><p role="status">{status}</p><Link href="/dashboard/profile">Open account settings</Link></div></section></main>;
}
