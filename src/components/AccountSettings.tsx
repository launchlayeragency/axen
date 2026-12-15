"use client";
import { FormEvent, useEffect, useState } from "react";

type Account = {
  id: string;
  name: string;
  email: string;
  emailVerified: string | null;
  totpEnabled: boolean;
  role: string;
  createdAt: string;
};

export function AccountProfile() {
  const [account, setAccount] = useState<Account | null>(null);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    fetch("/api/account").then(async (response) => {
      const data = await response.json().catch(() => null);
      if (response.ok) { setAccount(data.user); setName(data.user.name); }
    }).catch(() => setMessage("Unable to load account details."));
  }, []);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage("");
    const response = await fetch("/api/account", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
    const data = await response.json().catch(() => null);
    if (!response.ok) setMessage(data?.error ?? "Unable to update profile");
    else { setAccount(data.user); setMessage("Profile updated."); }
  }
  return <section className="dashboard-empty"><h2>Account details</h2>{account ? <form className="auth-card" style={{ padding: 0, border: 0, background: "transparent", width: "100%" }} onSubmit={save}><label>Full name<input value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={100} required /></label><p>Email: {account.email}</p><p>Email status: {account.emailVerified ? "Verified" : "Not verified"}</p><p>Member since: {new Date(account.createdAt).toLocaleDateString()}</p><button type="submit">Save profile</button>{message&&<p role="status">{message}</p>}</form>:<p>Loading account details...</p>}</section>;
}

export function AccountSecurity() {
  const [enabled, setEnabled] = useState(false);
  const [verified, setVerified] = useState<boolean | null>(null);
  const [setupSecret, setSetupSecret] = useState("");
  const [setupCode, setSetupCode] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/account").then(async (response) => { const data = await response.json().catch(() => null); if (response.ok) { setVerified(Boolean(data.user.emailVerified)); } });
    fetch("/api/account/2fa").then(async (response) => { const data = await response.json().catch(() => null); if (response.ok) setEnabled(data.enabled); });
  }, []);

  async function sendVerification() {
    setError(""); setMessage("");
    const response = await fetch("/api/auth/verify-email", { method: "POST" });
    const data = await response.json().catch(() => null);
    if (!response.ok) setError(data?.error ?? "Unable to send verification email");
    else setMessage("Verification email sent.");
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage("");
    const response = await fetch("/api/account/password", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ currentPassword, newPassword }) });
    const data = await response.json().catch(() => null);
    if (!response.ok) setError(data?.error ?? "Unable to change password");
    else { setMessage("Password changed. Existing sessions are now invalid."); setCurrentPassword(""); setNewPassword(""); }
  }

  async function setup2fa() {
    setError(""); setMessage("");
    const response = await fetch("/api/account/2fa", { method: "POST" });
    const data = await response.json().catch(() => null);
    if (!response.ok) setError(data?.error ?? "Unable to start 2FA setup");
    else setSetupSecret(data.secret);
  }

  async function enable2fa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage("");
    const response = await fetch("/api/account/2fa", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ secret: setupSecret, code: setupCode }) });
    const data = await response.json().catch(() => null);
    if (!response.ok) setError(data?.error ?? "Unable to enable 2FA");
    else { setEnabled(true); setSetupSecret(""); setSetupCode(""); setMessage("Two-factor authentication enabled."); }
  }

  async function disable2fa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage("");
    const response = await fetch("/api/account/2fa", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: disableCode }) });
    const data = await response.json().catch(() => null);
    if (!response.ok) setError(data?.error ?? "Unable to disable 2FA");
    else { setEnabled(false); setDisableCode(""); setMessage("Two-factor authentication disabled."); }
  }

  return <section className="dashboard-empty"><h2>Security</h2>{error&&<p role="alert" style={{ color: "#ff9ab8" }}>{error}</p>}{message&&<p role="status">{message}</p>}<article><h3>Email verification</h3><p>{verified === null ? "Checking..." : verified ? "Your email address is verified." : "Your email address is not verified."}</p>{verified === false&&<button type="button" onClick={sendVerification}>Send verification email</button>}</article><article><h3>Change password</h3><form onSubmit={changePassword}><label>Current password<input type="password" value={currentPassword} onChange={(event)=>setCurrentPassword(event.target.value)} required /></label><label>New password<input type="password" value={newPassword} onChange={(event)=>setNewPassword(event.target.value)} minLength={10} required /></label><button type="submit">Change password</button></form></article><article><h3>Two-factor authentication</h3><p>Status: {enabled ? "Enabled" : "Disabled"}</p>{enabled ? <form onSubmit={disable2fa}><label>Authenticator code<input inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={disableCode} onChange={(event)=>setDisableCode(event.target.value)} required /></label><button type="submit">Disable 2FA</button></form> : <><button type="button" onClick={setup2fa}>Set up 2FA</button>{setupSecret&&<form onSubmit={enable2fa}><p>Enter this secret in your authenticator app: <code>{setupSecret}</code></p><label>Authenticator code<input inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={setupCode} onChange={(event)=>setSetupCode(event.target.value)} required /></label><button type="submit">Enable 2FA</button></form>}</>}</article></section>;
}
