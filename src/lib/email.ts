import { z } from "zod";

const responseSchema = z.object({ id: z.string().optional() });

export function isAccountEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

export async function sendOrderReceipt(input: {
  email: string;
  customerName: string;
  orderNumber: string;
  totalAmount: number;
  currency: string;
  productNames: string[];
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!isAccountEmailConfigured() || !apiKey || !from) return "disabled" as const;

  const productList = input.productNames.map((name) => `<li>${escapeHtml(name)}</li>`).join("");
  const total = new Intl.NumberFormat("en-US", { style: "currency", currency: input.currency }).format(input.totalAmount / 100);
  const html = `<p>Hello ${escapeHtml(input.customerName)},</p><p>Payment for order <strong>${escapeHtml(input.orderNumber)}</strong> is confirmed.</p><ul>${productList}</ul><p>Total paid: <strong>${escapeHtml(total)}</strong></p><p>Your downloads and license keys are available in your AXEN account.</p>`;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [input.email],
      subject: `Payment receipt for ${input.orderNumber}`,
      html,
      text: `Payment for order ${input.orderNumber} is confirmed. Total paid: ${total}. Your downloads and license keys are available in your AXEN account.`,
    }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Receipt email delivery failed with HTTP ${response.status}`);
  const result = responseSchema.safeParse(await response.json().catch(() => null));
  if (!result.success) throw new Error("Receipt email provider returned an invalid response");
  return "sent" as const;
}

export async function sendAccountEmail(input: {
  email: string;
  subject: string;
  heading: string;
  message: string;
  actionUrl?: string;
  actionLabel?: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return "disabled" as const;
  const action = input.actionUrl
    ? `<p><a href="${escapeHtml(input.actionUrl)}">${escapeHtml(input.actionLabel ?? "Continue")}</a></p>`
    : "";
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [input.email],
      subject: input.subject,
      html: `<p>${escapeHtml(input.heading)}</p><p>${escapeHtml(input.message)}</p>${action}`,
      text: `${input.heading}\n\n${input.message}${input.actionUrl ? `\n\n${input.actionLabel ?? "Continue"}: ${input.actionUrl}` : ""}`,
    }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Account email delivery failed with HTTP ${response.status}`);
  return "sent" as const;
}
