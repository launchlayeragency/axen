"use client";
import { FormEvent, useEffect, useState } from "react";

type Mt5Account = {
  id: string;
  brokerName: string;
  serverName: string;
  loginNumber: string;
  accountCurrency: string | null;
  accountType: string | null;
  leverage: number | null;
  balance: number | null;
  equity: number | null;
  status: string;
  lastConnectedAt: string | null;
  lastVerifiedAt: string | null;
  lastError: string | null;
};

export function Mt5Accounts() {
  const [accounts, setAccounts] = useState<Mt5Account[]>([]);
  const [brokerName, setBrokerName] = useState("");
  const [serverName, setServerName] = useState("");
  const [loginNumber, setLoginNumber] = useState("");
  const [tradingPassword, setTradingPassword] = useState("");
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const response = await fetch("/api/trading-accounts");
    const data = await response.json().catch(() => null);
    if (response.ok) setAccounts(data.accounts);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/trading-accounts")
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (active && response.ok) setAccounts(data.accounts);
      })
      .catch(() => {
        if (active) setError("Unable to load MT5 accounts.");
      });
    return () => { active = false; };
  }, []);

  async function connect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setStatusMessage("");
    const response = await fetch("/api/trading-accounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ brokerName, serverName, loginNumber, tradingPassword }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) setError(data?.error ?? "Unable to connect MT5 account");
    else {
      setStatusMessage("MT5 account verified successfully.");
      setBrokerName(""); setServerName(""); setLoginNumber(""); setTradingPassword("");
      await load();
    }
    setBusy(false);
  }

  async function verify(id: string) {
    setBusy(true); setError(""); setStatusMessage("");
    const response = await fetch(`/api/trading-accounts/${encodeURIComponent(id)}/verify`, { method: "POST" });
    const data = await response.json().catch(() => null);
    if (!response.ok) setError(data?.error ?? "Unable to verify MT5 account");
    else setStatusMessage("MT5 connection verified.");
    await load();
    setBusy(false);
  }

  async function disconnect(id: string) {
    setBusy(true); setError(""); setStatusMessage("");
    const response = await fetch("/api/trading-accounts", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) setError(data?.error ?? "Unable to disconnect MT5 account");
    else setStatusMessage("MT5 account disconnected and trading credentials revoked.");
    await load();
    setBusy(false);
  }

  return <section className="dashboard-empty"><h2>MT5 Trading Accounts</h2>{error&&<p role="alert" style={{color:"#ff9ab8"}}>{error}</p>}{statusMessage&&<p role="status">{statusMessage}</p>}<form className="auth-card" style={{width:"100%",maxWidth:"720px",padding:"18px",marginBottom:"18px"}} onSubmit={connect}><h3>Connect MT5 account</h3><div className="form-grid"><label>Broker name<input value={brokerName} onChange={(event)=>setBrokerName(event.target.value)} minLength={2} maxLength={100} required /></label><label>MT5 server<input value={serverName} onChange={(event)=>setServerName(event.target.value)} minLength={2} maxLength={128} required /></label><label>Login number<input value={loginNumber} onChange={(event)=>setLoginNumber(event.target.value)} inputMode="numeric" pattern="[0-9]{1,32}" maxLength={32} required /></label><label>Trading password<input type="password" value={tradingPassword} onChange={(event)=>setTradingPassword(event.target.value)} minLength={1} maxLength={128} required /></label></div><button type="submit" disabled={busy}>{busy?"Working...":"Connect and verify account"}</button></form>{accounts.length ? accounts.map((account)=><article key={account.id} style={{borderTop:"1px solid #293251",paddingTop:"14px",marginTop:"14px"}}><h3>{account.brokerName} · {account.loginNumber}</h3><p>Status: {account.status}</p><p>Server: {account.serverName}</p><p>Currency: {account.accountCurrency ?? "Automatically detected after verification"}</p><p>Account type: {account.accountType ?? "Automatically detected after verification"}</p><p>Balance: {account.balance === null ? "-" : account.balance.toFixed(2)} · Equity: {account.equity === null ? "-" : account.equity.toFixed(2)} · Leverage: {account.leverage ?? "-"}</p>{account.lastVerifiedAt&&<p>Last verified: {new Date(account.lastVerifiedAt).toLocaleString()}</p>}{account.lastError&&<p role="alert">Error: {account.lastError}</p>}<div style={{display:"flex",gap:"8px"}}><button type="button" disabled={busy} onClick={()=>void verify(account.id)}>Verify connection</button><button type="button" disabled={busy} onClick={()=>void disconnect(account.id)}>Disconnect account</button></div></article>):<p>No MT5 accounts connected.</p>}</section>;
}
