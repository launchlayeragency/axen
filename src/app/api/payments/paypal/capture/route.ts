import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/customer-auth";
import { capturePayPalOrder } from "@/lib/payment-providers";
import { completePaidOrder } from "@/lib/payment-fulfillment";

const schema = z.object({
  orderId: z.string().min(1).max(64),
  paypalOrderId: z.string().min(1).max(255),
});

export async function POST(request: Request) {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid PayPal checkout details" }, { status: 400 });

  const order = await prisma.order.findFirst({
    where: { id: parsed.data.orderId, userId: access.user.id },
    include: { payments: { where: { provider: "paypal" }, select: { providerPaymentId: true } } },
  });
  if (!order) return Response.json({ error: "Order not found" }, { status: 404 });
  if (order.status === "PAID") return Response.json({ paid: true, orderId: order.id });
  if (order.status !== "PENDING" || order.payments[0]?.providerPaymentId !== parsed.data.paypalOrderId) {
    return Response.json({ error: "PayPal checkout does not match a pending order" }, { status: 409 });
  }

  try {
    const capture = await capturePayPalOrder(parsed.data.paypalOrderId);
    if (capture.orderReference !== order.id || capture.providerOrderId !== parsed.data.paypalOrderId) {
      return Response.json({ error: "PayPal order reference could not be verified" }, { status: 400 });
    }

    const result = await completePaidOrder({
      orderId: order.id,
      provider: "paypal",
      providerPaymentId: capture.providerOrderId,
      amount: capture.amount,
      currency: capture.currency,
    });
    if (result === "AMOUNT_MISMATCH") return Response.json({ error: "Payment amount does not match the order" }, { status: 400 });
    if (result === "INVALID_STATE") return Response.json({ error: "Order cannot be fulfilled" }, { status: 409 });
    if (result === "NOT_FOUND") return Response.json({ error: "Order not found" }, { status: 404 });
    return Response.json({ paid: true, orderId: order.id, captureId: capture.captureId });
  } catch (error) {
    console.error("PayPal capture failed", error);
    return Response.json({ error: "PayPal could not confirm this payment. Please retry or contact support." }, { status: 502 });
  }
}
