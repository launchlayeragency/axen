import { prisma } from "@/lib/prisma";
import { products as demoProducts } from "@/lib/products";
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
  oldPrice: number | null;
  badge: string;
  color: string;
  category: { name: string };
  images: { url: string }[];
}) {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    category: product.category.name,
    platform: product.platform,
    extra: product.extra,
    timeframe: product.timeframe ?? "",
    price: product.price / 100,
    oldPrice: product.oldPrice === null ? null : product.oldPrice / 100,
    badge: product.badge,
    color: product.color,
    copy: product.summary,
    imageUrl: product.images[0]?.url ?? null,
  };
}

export async function GET() {
  await connection();
  if (!process.env.DATABASE_URL) {
    return Response.json(demoProducts.map((product) => ({
      ...product,
      imageUrl: null,
    })));
  }
  const items = await prisma.product.findMany({
    where: { published: true },
    orderBy: { createdAt: "desc" },
    include: { category: true, images: { orderBy: { sortOrder: "asc" }, take: 1 } },
  });
  return Response.json(items.map(publicProduct), {
    headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" },
  });
}
