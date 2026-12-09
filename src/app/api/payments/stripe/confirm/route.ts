import Stripe from "stripe";
import { z } from "zod";
import { requireCustomer } from "@/lib/customer-auth";
import { completePaidOrder } from "@/lib/payment-fulfillment";

const schema = z.object({ sessionId: z.string().min(1).max(255) });

export async function POST(request: Request) {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const apiKey = process.env.STRIPE_SECRET_KEY;
  if (!apiKey) return Response.json({ error: "Stripe is not configured" }, { status: 503 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid checkout session" }, { status: 400 });

  const stripe = new Stripe(apiKey);
  const session = await stripe.checkout.sessions.retrieve(parsed.data.sessionId);
  if (session.metadata?.userId !== access.user.id || !session.metadata.orderId) {
    return Response.json({ error: "Checkout session does not belong to this account" }, { status: 403 });
  }
  if (session.payment_status !== "paid") return Response.json({ paid: false, pending: true });

  const result = await completePaidOrder({
    orderId: session.metadata.orderId,
    provider: "stripe",
    providerPaymentId: session.id,
    amount: session.amount_total ?? 0,
    currency: session.currency ?? "",
  });
  if (result === "NOT_FOUND") return Response.json({ error: "Order not found" }, { status: 404 });
  if (result === "AMOUNT_MISMATCH") return Response.json({ error: "Payment amount does not match the order" }, { status: 400 });
  if (result === "INVALID_STATE") return Response.json({ error: "Order cannot be fulfilled" }, { status: 409 });
  return Response.json({ paid: true, orderId: session.metadata.orderId });
}
