"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

export type CustomerSupportTicket = {
  id: string;
  subject: string;
  message: string;
  status: string;
  messages: Array<{
    id: string;
    senderId: string | null;
    content: string;
    createdAt: string;
  }>;
};

export function CustomerSupportTickets({
  tickets: initialTickets,
  currentUserId,
}: {
  tickets: CustomerSupportTicket[];
  currentUserId: string;
}) {
  const [tickets, setTickets] = useState(initialTickets);
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [savingTicketId, setSavingTicketId] = useState("");
  const [error, setError] = useState("");

  async function submitReply(event: FormEvent<HTMLFormElement>, ticket: CustomerSupportTicket) {
    event.preventDefault();
    const content = replies[ticket.id]?.trim();
    if (!content) return;

    setSavingTicketId(ticket.id);
    setError("");
    try {
      const response = await fetch(`/api/support/tickets/${ticket.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: content }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Unable to send your reply");

      setTickets((current) => current.map((item) => item.id === ticket.id
        ? { ...item, status: "OPEN", messages: [...item.messages, data.message] }
        : item));
      setReplies((current) => ({ ...current, [ticket.id]: "" }));
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Unable to send your reply");
    } finally {
      setSavingTicketId("");
    }
  }

  return <section className="dashboard-empty">
    <h2>Support Tickets</h2>
    {error && <p role="alert">{error}</p>}
    {tickets.length ? <div className="customer-support-list">{tickets.map((ticket) => <article className="customer-support-ticket" key={ticket.id}>
      <h3>{ticket.subject} · {ticket.status}</h3>
      <div className="customer-support-messages">
        {ticket.messages.length ? ticket.messages.map((message) => <blockquote key={message.id}>
          <b>{message.senderId === currentUserId ? "You" : "Support"}</b>
          <p>{message.content}</p>
          <small>{new Date(message.createdAt).toLocaleString()}</small>
        </blockquote>) : <blockquote><b>You</b><p>{ticket.message}</p></blockquote>}
      </div>
      <form onSubmit={(event) => void submitReply(event, ticket)}>
        <label>Reply<textarea required minLength={1} maxLength={5000} value={replies[ticket.id] ?? ""} onChange={(event) => setReplies((current) => ({ ...current, [ticket.id]: event.target.value }))} /></label>
        <button type="submit" disabled={savingTicketId === ticket.id}>{savingTicketId === ticket.id ? "Sending…" : "Send reply"}</button>
      </form>
    </article>)}</div> : <p>No support tickets yet. <Link href="/contact">Contact support</Link></p>}
  </section>;
}
