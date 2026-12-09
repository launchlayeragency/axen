import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/customer-auth";
import { getCouponDiscount } from "@/lib/checkout-pricing";

const schema = z.object({ code: z.string().trim().min(1).max(64) });

export async function POST(request: Request) {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Enter a coupon code" }, { status: 400 });

  const cart = await prisma.cart.findUnique({
    where: { userId: access.user.id },
    include: {
      items: {
        where: { product: { published: true } },
        include: { product: { select: { price: true, salePrice: true } } },
      },
    },
  });
  const subtotal = cart?.items.reduce(
    (sum, item) => sum + (item.product.salePrice ?? item.product.price) * item.quantity,
    0,
  ) ?? 0;
  const coupon = await prisma.coupon.findFirst({
    where: { code: { equals: parsed.data.code.toUpperCase(), mode: "insensitive" } },
  });
  const discountAmount = coupon && getCouponDiscount(subtotal, coupon);
  if (!coupon || discountAmount === null || discountAmount === undefined) {
    return Response.json({ error: "This coupon is invalid or expired" }, { status: 400 });
  }

  return Response.json({ code: coupon.code, discountAmount, totalAmount: subtotal - discountAmount });
}
