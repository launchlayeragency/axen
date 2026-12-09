import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";

const updateSchema = z.object({
  productId: z.string().min(1).max(64),
  downloadLimit: z.number().int().min(1).max(1000),
});

export async function GET() {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const [logs, products] = await Promise.all([
    prisma.downloadLog.findMany({ orderBy: { createdAt: "desc" }, take: 200 }),
    prisma.product.findMany({
      select: { id: true, name: true, downloadLimit: true },
      orderBy: { name: "asc" },
      take: 200,
    }),
  ]);
  const userIds = [...new Set(logs.map((log) => log.userId))];
  const productIds = [...new Set(logs.map((log) => log.productId))];
  const [users, loggedProducts] = await Promise.all([
    prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true, email: true } }),
    prisma.product.findMany({ where: { id: { in: productIds } }, select: { id: true, name: true } }),
  ]);
  const userById = new Map(users.map((user) => [user.id, user]));
  const productById = new Map(loggedProducts.map((product) => [product.id, product]));
  return Response.json({
    products,
    downloads: logs.map((log) => ({
      ...log,
      user: userById.get(log.userId) ?? null,
      product: productById.get(log.productId) ?? null,
    })),
  });
}

export async function PATCH(request: Request) {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid download limit" }, { status: 400 });
  const updated = await prisma.product.updateMany({
    where: { id: parsed.data.productId },
    data: { downloadLimit: parsed.data.downloadLimit },
  });
  if (!updated.count) return Response.json({ error: "Product not found" }, { status: 404 });
  await prisma.auditLog.create({
    data: { actorId: access.user.id, action: "PRODUCT_DOWNLOAD_LIMIT_UPDATED", entity: "Product", entityId: parsed.data.productId },
  });
  return Response.json({ updated: true });
}
