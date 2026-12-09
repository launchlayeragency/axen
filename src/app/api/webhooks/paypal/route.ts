import { z } from "zod";
import { completePaidOrder } from "@/lib/payment-fulfillment";
import { capturePayPalOrder, verifyPayPalWebhook } from "@/lib/payment-providers";

const eventSchema = z.object({
  id: z.string().min(1),
  event_type: z.string().min(1),
  resource: z.record(z.string(), z.unknown()),
});
const captureResourceSchema = z.object({
  id: z.string().min(1),
  status: z.string(),
  amount: z.object({ currency_code: z.string(), value: z.string() }),
});

export async function POST(request: Request) {
  if (!process.env.PAYPAL_WEBHOOK_ID || !process.env.PAYPAL_CLIENT_ID || !process.env.PAYPAL_CLIENT_SECRET) {
    return Response.json({ error: "PayPal webhook is not configured" }, { status: 503 });
  }
  const event = eventSchema.safeParse(await request.json().catch(() => null));
  if (!event.success) return Response.json({ error: "Invalid PayPal event" }, { status: 400 });

  let validSignature: boolean;
  try {
    validSignature = await verifyPayPalWebhook(event.data, request.headers);
  } catch (error) {
    console.error("PayPal webhook verification failed", error);
    return Response.json({ error: "Unable to verify PayPal event" }, { status: 502 });
  }
  if (!validSignature) return Response.json({ error: "Invalid PayPal signature" }, { status: 400 });
  if (event.data.event_type !== "PAYMENT.CAPTURE.COMPLETED") return Response.json({ received: true });

  const resource = captureResourceSchema.safeParse(event.data.resource);
  if (!resource.success || resource.data.status !== "COMPLETED") {
    return Response.json({ error: "PayPal capture is incomplete" }, { status: 400 });
  }

  const relatedIds = z.object({ supplementary_data: z.object({ related_ids: z.object({ order_id: z.string().min(1) }) }) })
    .safeParse(event.data.resource);
  if (!relatedIds.success) return Response.json({ error: "PayPal capture has no related order" }, { status: 400 });

  try {
    const capture = await capturePayPalOrder(relatedIds.data.supplementary_data.related_ids.order_id);
    if (capture.captureId !== resource.data.id) return Response.json({ error: "PayPal capture reference mismatch" }, { status: 400 });

    const result = await completePaidOrder({
      orderId: capture.orderReference,
      provider: "paypal",
      providerEventId: event.data.id,
      providerPaymentId: capture.providerOrderId,
      amount: capture.amount,
      currency: capture.currency,
    });
    if (result === "NOT_FOUND") return Response.json({ error: "Order not found" }, { status: 404 });
    if (result === "AMOUNT_MISMATCH") return Response.json({ error: "Payment amount does not match the order" }, { status: 400 });
    if (result === "INVALID_STATE") return Response.json({ error: "Order cannot be fulfilled" }, { status: 409 });
    return Response.json({ received: true });
  } catch (error) {
    console.error("PayPal webhook fulfillment failed", error);
    return Response.json({ error: "PayPal event could not be fulfilled" }, { status: 502 });
  }
}
