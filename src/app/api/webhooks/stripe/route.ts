import Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { completePaidOrder } from "@/lib/payment-fulfillment";

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const apiKey = process.env.STRIPE_SECRET_KEY;
  if (!secret || !apiKey) return Response.json({ error: "Stripe webhook is not configured" }, { status: 503 });

  const signature = request.headers.get("stripe-signature");
  if (!signature) return Response.json({ error: "Missing Stripe signature" }, { status: 400 });

  const stripe = new Stripe(apiKey);
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return Response.json({ error: "Invalid Stripe signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object;
    const orderId = session.metadata?.orderId;
    if (!orderId) return Response.json({ error: "Checkout session is missing its order reference" }, { status: 400 });
    if (session.payment_status !== "paid") return Response.json({ received: true, pending: true });

    const result = await completePaidOrder({
      orderId,
      provider: "stripe",
      providerEventId: event.id,
      providerPaymentId: session.id,
      amount: session.amount_total ?? 0,
      currency: session.currency ?? "",
    });
    if (result === "NOT_FOUND") return Response.json({ error: "Order not found" }, { status: 404 });
    if (result === "AMOUNT_MISMATCH") return Response.json({ error: "Payment amount does not match the order" }, { status: 400 });
    if (result === "INVALID_STATE") return Response.json({ error: "Order cannot be fulfilled" }, { status: 409 });
  }

  if (event.type === "checkout.session.async_payment_failed") {
    const session = event.data.object;
    const orderId = session.metadata?.orderId;
    if (orderId) {
      await prisma.$transaction(async (transaction) => {
        const payment = await transaction.payment.findFirst({
          where: { orderId, provider: "stripe", providerPaymentId: session.id, status: "PENDING" },
          select: { id: true },
        });
        if (!payment) return;
        await transaction.payment.update({
          where: { id: payment.id },
          data: { status: "FAILED", providerEventId: event.id },
        });
        await transaction.order.updateMany({
          where: { id: orderId, status: "PENDING" },
          data: { status: "FAILED" },
        });
      });
    }
  }

  return Response.json({ received: true });
}
