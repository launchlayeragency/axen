import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/customer-auth";

const addSchema = z.object({
  productSlug: z.string().min(1).max(160),
  quantity: z.number().int().min(1).max(10).default(1),
});

const removeSchema = z.object({
  productId: z.string().min(1).max(64).optional(),
});

function presentCart(cart: {
  items: Array<{
    id: string;
    productId: string;
    quantity: number;
    product: {
      name: string;
      slug: string;
      price: number;
      salePrice: number | null;
      images: Array<{ url: string }>;
    };
  }>;
}) {
  return cart.items.map(({ id, productId, quantity, product }) => ({
    id,
    productId,
    quantity,
    name: product.name,
    slug: product.slug,
    unitAmount: product.salePrice ?? product.price,
    imageUrl: product.images[0]?.url ?? null,
  }));
}

export async function GET() {
  const access = await requireCustomer();
  if (access.response) return access.response;

  const cart = await prisma.cart.findUnique({
    where: { userId: access.user.id },
    include: {
      items: {
        where: { product: { published: true } },
        include: {
          product: { select: { name: true, slug: true, price: true, salePrice: true, images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } } } },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  return Response.json({ items: cart ? presentCart(cart) : [] });
}

export async function POST(request: Request) {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const parsed = addSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid cart item" }, { status: 400 });

  const updatedCart = await prisma.$transaction(async (transaction) => {
    const product = await transaction.product.findFirst({
      where: { slug: parsed.data.productSlug, published: true },
      select: { id: true },
    });
    if (!product) return null;

    const cart = await transaction.cart.upsert({
      where: { userId: access.user.id },
      create: { userId: access.user.id },
      update: {},
    });
    const key = { cartId_productId: { cartId: cart.id, productId: product.id } };
    const currentItem = await transaction.cartItem.findUnique({ where: key });
    const quantity = (currentItem?.quantity ?? 0) + parsed.data.quantity;
    if (quantity > 10) return { limitReached: true as const };

    await transaction.cartItem.upsert({
      where: key,
      create: { cartId: cart.id, productId: product.id, quantity },
      update: { quantity },
    });
    return { limitReached: false as const };
  });
  if (!updatedCart) return Response.json({ error: "Product not found" }, { status: 404 });
  if (updatedCart.limitReached) return Response.json({ error: "A maximum of 10 copies of a product may be added" }, { status: 400 });
  return GET();
}

export async function DELETE(request: Request) {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const parsed = removeSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "Invalid cart request" }, { status: 400 });

  const cart = await prisma.cart.findUnique({ where: { userId: access.user.id }, select: { id: true } });
  if (cart) {
    await prisma.cartItem.deleteMany({
      where: { cartId: cart.id, ...(parsed.data.productId ? { productId: parsed.data.productId } : {}) },
    });
  }
  return GET();
}
