import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/customer-auth";

const addSchema = z.object({ productSlug: z.string().min(1).max(160) });
const removeSchema = z.object({ productId: z.string().min(1).max(64) });

export async function GET() {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const items = await prisma.wishlist.findMany({
    where: { userId: access.user.id },
    include: { product: { include: { category: { select: { name: true } }, images: { orderBy: { sortOrder: "asc" }, take: 1 } } } },
    orderBy: { createdAt: "desc" },
  });
  return Response.json({ items: items.map(({ id, createdAt, product }) => ({
    id, createdAt, productId: product.id, name: product.name, slug: product.slug,
    price: product.salePrice ?? product.price, category: product.category.name,
    imageUrl: product.images[0]?.url ?? null,
  })) });
}

export async function POST(request: Request) {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const parsed = addSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid wishlist product" }, { status: 400 });
  const product = await prisma.product.findFirst({
    where: { slug: parsed.data.productSlug, published: true },
    select: { id: true },
  });
  if (!product) return Response.json({ error: "Product not found" }, { status: 404 });

  await prisma.wishlist.upsert({
    where: { userId_productId: { userId: access.user.id, productId: product.id } },
    create: { userId: access.user.id, productId: product.id },
    update: {},
  });
  return Response.json({ added: true }, { status: 201 });
}

export async function DELETE(request: Request) {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const parsed = removeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid wishlist item" }, { status: 400 });
  await prisma.wishlist.deleteMany({ where: { userId: access.user.id, productId: parsed.data.productId } });
  return Response.json({ removed: true });
}
