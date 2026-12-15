import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import { getPublishBlockReason } from "@/lib/product-publishing";

const productSchema = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  platform: z.enum(["MT4", "MT5", "TradingView", "Other"]),
  extra: z.string().trim().max(120).default(""),
  timeframe: z.string().trim().max(120).default(""),
  summary: z.string().trim().min(5).max(220),
  description: z.string().trim().min(10).max(10000),
  price: z.number().finite().min(0).max(100000),
  oldPrice: z.number().finite().min(0).max(100000).nullable().default(null),
  badge: z.string().trim().max(40).default(""),
  color: z.enum(["gold", "blue", "purple", "red"]).default("blue"),
  imageUrl: z.string().startsWith("/api/media/product-images/").nullable().default(null),
  published: z.boolean().default(false),
});

function toProduct(product: {
  id: string; name: string; slug: string; summary: string; description: string; platform: string;
  extra: string; timeframe: string; badge: string; color: string; price: number; oldPrice: number | null;
  published: boolean; category: { name: string }; images: { url: string; alt: string }[];
}) {
  return {
    ...product,
    category: product.category.name,
    price: product.price / 100,
    oldPrice: product.oldPrice === null ? null : product.oldPrice / 100,
    imageUrl: product.images[0]?.url ?? null,
  };
}

export async function GET() {
  const access = await requireAdmin();
  if (access.response) return access.response;

  const items = await prisma.product.findMany({
    orderBy: { updatedAt: "desc" },
    include: { category: true, images: { orderBy: { sortOrder: "asc" }, take: 1 } },
  });
  return Response.json(items.map(toProduct));
}

export async function POST(request: Request) {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const parsed = productSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid product details", details: parsed.error.flatten() }, { status: 400 });

  const data = parsed.data;
  const publishBlockReason = getPublishBlockReason(data.published, 0);
  if (publishBlockReason) return Response.json({ error: publishBlockReason }, { status: 409 });

  const slugBase = data.name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const slug = `${slugBase}-${crypto.randomUUID().slice(0, 8)}`;
  const categorySlug = data.category.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  const category = await prisma.productCategory.upsert({
    where: { slug: categorySlug },
    create: { name: data.category, slug: categorySlug },
    update: { name: data.category },
  });
  const product = await prisma.product.create({
    data: {
      name: data.name,
      slug,
      summary: data.summary,
      description: data.description,
      platform: data.platform,
      extra: data.extra,
      timeframe: data.timeframe,
      price: Math.round(data.price * 100),
      oldPrice: data.oldPrice === null ? null : Math.round(data.oldPrice * 100),
      badge: data.badge,
      color: data.color,
      published: data.published,
      categoryId: category.id,
      images: data.imageUrl ? { create: { url: data.imageUrl, alt: data.name } } : undefined,
    },
    include: { category: true, images: { orderBy: { sortOrder: "asc" }, take: 1 } },
  });
  await prisma.auditLog.create({
    data: { actorId: access.user.id, action: "PRODUCT_CREATED", entity: "Product", entityId: product.id },
  });
  return Response.json(toProduct(product), { status: 201 });
}
