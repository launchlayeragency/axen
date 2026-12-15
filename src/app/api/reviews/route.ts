import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/customer-auth";

const schema = z.object({
  productId: z.string().min(1).max(64),
  rating: z.number().int().min(1).max(5),
  content: z.string().trim().min(10).max(2000),
});

export async function GET(request: Request) {
  if (!process.env.DATABASE_URL) return Response.json({ error: "Database is not configured" }, { status: 503 });
  const productSlug = new URL(request.url).searchParams.get("product");
  if (productSlug && productSlug.length > 160) return Response.json({ error: "Product is invalid" }, { status: 400 });
  let product;
  let reviews;
  try {
    product = productSlug ? await prisma.product.findFirst({
      where: { slug: productSlug, published: true },
      select: { id: true },
    }) : null;
    if (productSlug && !product) return Response.json({ error: "Product not found" }, { status: 404 });
    reviews = await prisma.review.findMany({
    where: { ...(product ? { productId: product.id } : {}), verified: true, moderated: true },
    include: { user: { select: { name: true } }, product: { select: { name: true, slug: true } } },
    orderBy: { createdAt: "desc" },
    take: 12,
    });
  } catch (error) {
    console.error("Review database query failed", error instanceof Error ? error.message : "Unknown database error");
    return Response.json({ error: "Database temporarily unavailable" }, { status: 503 });
  }
  return Response.json({ reviews: reviews.map(({ id, rating, content, createdAt, user, product: reviewProduct }) => ({
    id, rating, content, createdAt, name: user.name, productName: reviewProduct.name, productSlug: reviewProduct.slug,
  })) });
}

export async function POST(request: Request) {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Review details are invalid" }, { status: 400 });
  const purchase = await prisma.orderItem.findFirst({
    where: { productId: parsed.data.productId, order: { userId: access.user.id, status: "PAID" } },
    select: { id: true },
  });
  if (!purchase) return Response.json({ error: "A paid purchase is required to review this product" }, { status: 403 });

  try {
    const review = await prisma.review.create({
      data: {
        userId: access.user.id,
        productId: parsed.data.productId,
        rating: parsed.data.rating,
        content: parsed.data.content,
        verified: true,
        moderated: false,
      },
      select: { id: true, rating: true, content: true, createdAt: true },
    });
    return Response.json({ review, message: "Your verified review is awaiting moderation." }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return Response.json({ error: "You have already reviewed this product" }, { status: 409 });
    }
    throw error;
  }
}
