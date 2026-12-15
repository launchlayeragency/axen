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

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const { id } = await context.params;
  const parsed = productSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid product details", details: parsed.error.flatten() }, { status: 400 });

  const existing = await prisma.product.findUnique({
    where: { id },
    include: {
      category: true,
      files: { select: { id: true } },
      versions: { select: { id: true } },
    },
  });
  if (!existing) return Response.json({ error: "Product not found" }, { status: 404 });
  const data = parsed.data;
  const publishBlockReason = getPublishBlockReason(data.published, existing.files.length + existing.versions.length);
  if (publishBlockReason) return Response.json({ error: publishBlockReason }, { status: 409 });

  const categorySlug = data.category.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const category = await prisma.productCategory.upsert({
    where: { slug: categorySlug },
    create: { name: data.category, slug: categorySlug },
    update: { name: data.category },
  });

  const product = await prisma.$transaction(async (tx) => {
    await tx.productImage.deleteMany({ where: { productId: id } });
    return tx.product.update({
      where: { id },
      data: {
        name: data.name,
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
  });
  await prisma.auditLog.create({
    data: { actorId: access.user.id, action: "PRODUCT_UPDATED", entity: "Product", entityId: product.id },
  });
  return Response.json({
    ...product,
    category: product.category.name,
    price: product.price / 100,
    oldPrice: product.oldPrice === null ? null : product.oldPrice / 100,
    imageUrl: product.images[0]?.url ?? null,
  });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const { id } = await context.params;
  const product = await prisma.product.findUnique({
    where: { id },
    select: { id: true, _count: { select: { orderItems: true, licenses: true } } },
  });
  if (!product) return Response.json({ error: "Product not found" }, { status: 404 });
  if (product._count.orderItems || product._count.licenses) {
    return Response.json({ error: "This product has purchase or license history. Unpublish it instead to preserve records." }, { status: 409 });
  }
  await prisma.product.delete({ where: { id } });
  await prisma.auditLog.create({
    data: { actorId: access.user.id, action: "PRODUCT_DELETED", entity: "Product", entityId: id },
  });
  return Response.json({ success: true });
}
