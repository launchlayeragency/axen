"use client";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [token] = useState(() => typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("token") ?? "");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setStatus(""); setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/auth/reset-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password: form.get("password") }) });
    const data = await response.json().catch(() => null);
    if (!response.ok) setError(data?.error ?? "Unable to reset password");
    else { setStatus("Password reset successfully."); router.replace("/login"); }
  }
  return <main className="inner-page"><AppHeader/><section className="auth-shell"><form className="auth-card" onSubmit={submit}><span>ACCOUNT RECOVERY</span><h1>Reset password</h1>{error&&<p role="alert">{error}</p>}{status&&<p role="status">{status}</p>}<label>New password<input name="password" type="password" minLength={10} maxLength={128} required/></label><button type="submit">Reset password</button></form></section></main>;
}
