import { prisma } from "@/lib/prisma";

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  if (!process.env.DATABASE_URL) return Response.json({ error: "Product catalog is not configured" }, { status: 503 });
  const product = await prisma.product.findFirst({
    where: { slug, published: true },
    include: {
      category: true,
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
      reviews: { where: { verified: true, moderated: true }, select: { rating: true } },
    },
  });
  if (!product) return Response.json({ error: "Product not found" }, { status: 404 });
  return Response.json({
    ...product,
    category: product.category.name,
    price: (product.salePrice ?? product.price) / 100,
    oldPrice: product.oldPrice === null ? null : product.oldPrice / 100,
    imageUrl: product.images[0]?.url ?? null,
    rating: product.reviews.length
      ? product.reviews.reduce((sum, review) => sum + review.rating, 0) / product.reviews.length
      : null,
    reviewCount: product.reviews.length,
  }, {
    headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" },
  });
}
