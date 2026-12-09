import { randomUUID } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/customer-auth";
import { getCouponDiscount } from "@/lib/checkout-pricing";
import { createPayPalCheckout, createStripeCheckout } from "@/lib/payment-providers";

const checkoutSchema = z.object({
  provider: z.enum(["stripe", "paypal"]),
  couponCode: z.string().trim().min(1).max(64).optional(),
});

export async function POST(request: Request) {
  const access = await requireCustomer();
  if (access.response) return access.response;

  const parsed = checkoutSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Choose a supported payment method" }, { status: 400 });
  if (!process.env.NEXT_PUBLIC_SITE_URL) return Response.json({ error: "Site URL is not configured" }, { status: 503 });
  if (parsed.data.provider === "stripe" && !process.env.STRIPE_SECRET_KEY) {
    return Response.json({ error: "Stripe checkout is not configured" }, { status: 503 });
  }
  if (parsed.data.provider === "paypal" && (!process.env.PAYPAL_CLIENT_ID || !process.env.PAYPAL_CLIENT_SECRET)) {
    return Response.json({ error: "PayPal checkout is not configured" }, { status: 503 });
  }

  const cart = await prisma.cart.findUnique({
    where: { userId: access.user.id },
    include: {
      items: {
        where: { product: { published: true } },
        include: { product: { select: { id: true, name: true, price: true, salePrice: true, published: true } } },
      },
    },
  });
  if (!cart?.items.length) return Response.json({ error: "Your cart is empty" }, { status: 400 });

  const subtotal = cart.items.reduce((sum, item) => {
    const unitAmount = item.product.salePrice ?? item.product.price;
    return sum + unitAmount * item.quantity;
  }, 0);
  if (!Number.isSafeInteger(subtotal) || subtotal <= 0) {
    return Response.json({ error: "The cart total is invalid" }, { status: 400 });
  }

  let couponCode: string | null = null;
  let discountAmount = 0;
  if (parsed.data.couponCode) {
    couponCode = parsed.data.couponCode.toUpperCase();
    const coupon = await prisma.coupon.findFirst({
      where: { code: { equals: couponCode, mode: "insensitive" } },
    });
    const discount = coupon && getCouponDiscount(subtotal, coupon);
    if (discount === null || discount === undefined) {
      return Response.json({ error: "This coupon is invalid or expired" }, { status: 400 });
    }
    discountAmount = discount;
  }

  const totalAmount = subtotal - discountAmount;
  if (totalAmount <= 0) {
    return Response.json({ error: "This coupon makes the order free; contact support to complete it" }, { status: 400 });
  }

  const orderNumber = `AXN-${Date.now()}-${randomUUID().slice(0, 8).toUpperCase()}`;
  const order = await prisma.order.create({
    data: {
      number: orderNumber,
      userId: access.user.id,
      currency: "USD",
      totalAmount,
      couponCode,
      discountAmount,
      items: {
        create: cart.items.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
          unitAmount: item.product.salePrice ?? item.product.price,
        })),
      },
      payments: {
        create: {
          provider: parsed.data.provider,
          status: "PENDING",
          amount: totalAmount,
          currency: "USD",
        },
      },
    },
    include: { payments: { select: { id: true } } },
  });

  try {
    if (parsed.data.provider === "stripe") {
      const session = await createStripeCheckout(totalAmount, order.number, order.id, access.user.id, access.user.email);
      if (!session.url) throw new Error("Stripe did not provide a checkout URL");
      await prisma.payment.update({
        where: { id: order.payments[0].id },
        data: { providerPaymentId: session.id },
      });
      return Response.json({ orderId: order.id, redirectUrl: session.url }, { status: 201 });
    }

    const session = await createPayPalCheckout(totalAmount, order.number, order.id);
    await prisma.payment.update({
      where: { id: order.payments[0].id },
      data: { providerPaymentId: session.id },
    });
    return Response.json({ orderId: order.id, redirectUrl: session.url }, { status: 201 });
  } catch (error) {
    await prisma.$transaction([
      prisma.order.update({ where: { id: order.id }, data: { status: "FAILED" } }),
      prisma.payment.update({ where: { id: order.payments[0].id }, data: { status: "FAILED" } }),
    ]);
    console.error("Checkout session creation failed", error);
    return Response.json({ error: "The payment provider could not start checkout. Please try again later." }, { status: 502 });
  }
}
