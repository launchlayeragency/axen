import { prisma } from "@/lib/prisma";
import { connection } from "next/server";

function publicProduct(product: {
  id?: string;
  name: string;
  slug: string;
  summary: string;
  platform: string;
  extra: string;
  timeframe?: string;
  price: number;
  salePrice?: number | null;
  oldPrice: number | null;
  badge: string;
  color: string;
  category: { name: string };
  images: { url: string }[];
  reviews: { rating: number }[];
}) {
  const rating = product.reviews.length
    ? product.reviews.reduce((sum, review) => sum + review.rating, 0) / product.reviews.length
    : null;
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    category: product.category.name,
    platform: product.platform,
    extra: product.extra,
    timeframe: product.timeframe ?? "",
    price: (product.salePrice ?? product.price) / 100,
    oldPrice: product.oldPrice === null ? null : product.oldPrice / 100,
    badge: product.badge,
    color: product.color,
    copy: product.summary,
    imageUrl: product.images[0]?.url ?? null,
    rating,
    reviewCount: product.reviews.length,
  };
}

export async function GET(request: Request) {
  await connection();
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length > 100) return Response.json({ error: "Search query is too long" }, { status: 400 });
  if (!process.env.DATABASE_URL) return Response.json({ error: "Product catalog is not configured" }, { status: 503 });
  let items;
  try {
    items = await prisma.product.findMany({
    where: {
      published: true,
      ...(query ? {
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { summary: { contains: query, mode: "insensitive" } },
          { description: { contains: query, mode: "insensitive" } },
          { platform: { contains: query, mode: "insensitive" } },
          { category: { name: { contains: query, mode: "insensitive" } } },
        ],
      } : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      category: true,
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
      reviews: { where: { verified: true, moderated: true }, select: { rating: true } },
    },
    });
  } catch (error) {
    console.error("Product catalog database query failed", error instanceof Error ? error.message : "Unknown database error");
    return Response.json({ error: "Database temporarily unavailable" }, { status: 503 });
  }
  return Response.json(items.map(publicProduct), {
    headers: { "Cache-Control": query ? "private, no-store" : "public, max-age=60, stale-while-revalidate=300" },
  });
}
