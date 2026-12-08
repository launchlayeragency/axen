import { prisma } from "@/lib/prisma";
import { products as demoProducts } from "@/lib/products";

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  if (!process.env.DATABASE_URL) {
    const product = demoProducts.find((item) => item.slug === slug);
    if (!product) return Response.json({ error: "Product not found" }, { status: 404 });
    return Response.json({
      ...product,
      summary: product.copy,
      description: `${product.copy}. Built for focused traders who want a clean, configurable workflow.`,
      category: product.category,
      timeframe: "",
      imageUrl: null,
    });
  }
  const product = await prisma.product.findFirst({
    where: { slug, published: true },
    include: { category: true, images: { orderBy: { sortOrder: "asc" }, take: 1 } },
  });
  if (!product) return Response.json({ error: "Product not found" }, { status: 404 });
  return Response.json({
    ...product,
    category: product.category.name,
    price: product.price / 100,
    oldPrice: product.oldPrice === null ? null : product.oldPrice / 100,
    imageUrl: product.images[0]?.url ?? null,
  }, {
    headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" },
  });
}
