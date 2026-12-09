import { Buffer } from "node:buffer";
import { z } from "zod";
import Stripe from "stripe";
import { formatMinorAmount } from "@/lib/checkout-pricing";

const paypalTokenSchema = z.object({ access_token: z.string().min(1) });
const paypalOrderSchema = z.object({
  id: z.string().min(1),
  links: z.array(z.object({ href: z.string().url(), rel: z.string() })),
});
const paypalCaptureOrderSchema = z.object({
  id: z.string().min(1),
  status: z.string(),
  purchase_units: z.array(z.object({
    custom_id: z.string().optional(),
    payments: z.object({
      captures: z.array(z.object({
        id: z.string().min(1),
        status: z.string(),
        amount: z.object({ currency_code: z.string(), value: z.string() }),
      })),
    }).optional(),
  })),
});
const paypalWebhookVerificationSchema = z.object({
  verification_status: z.enum(["SUCCESS", "FAILURE"]),
});

function paypalOrigin() {
  return process.env.PAYPAL_ENVIRONMENT === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";
}

async function getPayPalAccessToken() {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("PayPal credentials are not configured");

  const response = await fetch(`${paypalOrigin()}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });
  const token = paypalTokenSchema.safeParse(await response.json().catch(() => null));
  if (!response.ok || !token.success) throw new Error("PayPal authentication failed");
  return token.data.access_token;
}

export async function createStripeCheckout(
  amount: number,
  orderNumber: string,
  orderId: string,
  userId: string,
  userEmail: string,
) {
  const apiKey = process.env.STRIPE_SECRET_KEY;
  if (!apiKey) throw new Error("Stripe is not configured");
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!siteUrl) throw new Error("NEXT_PUBLIC_SITE_URL is not configured");

  const stripe = new Stripe(apiKey);
  return stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: userEmail,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: "usd",
        product_data: { name: `AXEN order ${orderNumber}` },
        unit_amount: amount,
      },
    }],
    metadata: { orderId, userId },
    success_url: `${siteUrl}/checkout?payment=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl}/checkout?payment=cancelled`,
  });
}

export async function createPayPalCheckout(
  amount: number,
  orderNumber: string,
  orderId: string,
) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!siteUrl) throw new Error("NEXT_PUBLIC_SITE_URL is not configured");
  const accessToken = await getPayPalAccessToken();
  const response = await fetch(`${paypalOrigin()}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [{
        reference_id: orderId,
        custom_id: orderId,
        invoice_id: orderNumber,
        amount: { currency_code: "USD", value: formatMinorAmount(amount) },
      }],
      application_context: {
        return_url: `${siteUrl}/checkout?payment=paypal&order_id=${encodeURIComponent(orderId)}`,
        cancel_url: `${siteUrl}/checkout?payment=cancelled`,
      },
    }),
    cache: "no-store",
  });
  const order = paypalOrderSchema.safeParse(await response.json().catch(() => null));
  if (!response.ok || !order.success) throw new Error("PayPal checkout could not be created");

  const approvalUrl = order.data.links.find((link) => link.rel === "approve")?.href;
  if (!approvalUrl) throw new Error("PayPal did not provide an approval URL");
  return { id: order.data.id, url: approvalUrl };
}

export async function getPayPalAccessTokenForCapture() {
  return getPayPalAccessToken();
}

export async function capturePayPalOrder(orderId: string) {
  const accessToken = await getPayPalAccessToken();
  const orderUrl = `${paypalOrigin()}/v2/checkout/orders/${encodeURIComponent(orderId)}`;
  const initialResponse = await fetch(orderUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  let response = initialResponse;
  let payload = await initialResponse.json().catch(() => null);
  let order = paypalCaptureOrderSchema.safeParse(payload);
  if (!initialResponse.ok || !order.success) throw new Error("PayPal order could not be verified");

  if (order.data.status !== "COMPLETED") {
    response = await fetch(`${orderUrl}/capture`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: "{}",
      cache: "no-store",
    });
    payload = await response.json().catch(() => null);
    order = paypalCaptureOrderSchema.safeParse(payload);
    if (!response.ok || !order.success) throw new Error("PayPal payment capture failed");
  }

  const capture = order.data.purchase_units
    .flatMap((unit) => unit.payments?.captures ?? [])
    .find((item) => item.status === "COMPLETED");
  const orderReference = order.data.purchase_units[0]?.custom_id;
  if (!capture || !orderReference) throw new Error("PayPal payment is not complete");
  const amountParts = /^(\d+)(?:\.(\d{1,2}))?$/.exec(capture.amount.value);
  if (!amountParts) throw new Error("PayPal returned an invalid payment amount");
  const amount = Number(amountParts[1]) * 100 + Number((amountParts[2] ?? "").padEnd(2, "0"));
  if (!Number.isSafeInteger(amount)) throw new Error("PayPal returned an invalid payment amount");

  return {
    orderReference,
    providerOrderId: order.data.id,
    captureId: capture.id,
    amount,
    currency: capture.amount.currency_code,
  };
}

export async function verifyPayPalWebhook(event: unknown, headers: Headers) {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID;
  if (!webhookId) throw new Error("PayPal webhook ID is not configured");
  const authAlgo = headers.get("paypal-auth-algo");
  const certUrl = headers.get("paypal-cert-url");
  const transmissionId = headers.get("paypal-transmission-id");
  const transmissionSignature = headers.get("paypal-transmission-sig");
  const transmissionTime = headers.get("paypal-transmission-time");
  if (!authAlgo || !certUrl || !transmissionId || !transmissionSignature || !transmissionTime) {
    return false;
  }

  const accessToken = await getPayPalAccessToken();
  const response = await fetch(`${paypalOrigin()}/v1/notifications/verify-webhook-signature`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      auth_algo: authAlgo,
      cert_url: certUrl,
      transmission_id: transmissionId,
      transmission_sig: transmissionSignature,
      transmission_time: transmissionTime,
      webhook_id: webhookId,
      webhook_event: event,
    }),
    cache: "no-store",
  });
  const result = paypalWebhookVerificationSchema.safeParse(await response.json().catch(() => null));
  if (!response.ok || !result.success) throw new Error("PayPal webhook signature could not be verified");
  return result.data.verification_status === "SUCCESS";
}
