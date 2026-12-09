"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function LicenseActivationForm({ licenseId }: { licenseId: string }) {
  const router = useRouter();
  const [accountNumber, setAccountNumber] = useState("");
  const [brokerServer, setBrokerServer] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function activate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);setError("");setMessage("");
    try {
      const response = await fetch(`/api/licenses/${encodeURIComponent(licenseId)}/activate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountNumber, brokerServer }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Unable to activate license");
      setMessage("Account activated.");
      router.refresh();
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Unable to activate license");
    } finally {setBusy(false)}
  }

  return <form onSubmit={activate}><label>Trading account<input required value={accountNumber} onChange={(event)=>setAccountNumber(event.target.value)} maxLength={64}/></label><label>Broker server (optional)<input value={brokerServer} onChange={(event)=>setBrokerServer(event.target.value)} maxLength={120}/></label><button type="submit" disabled={busy}>{busy?"Activating…":"Activate license"}</button>{error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}</form>;
}
