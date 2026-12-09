import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";

const schema = z.object({ name: z.string().trim().min(2).max(80) });

function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const { id } = await context.params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Enter a valid category name" }, { status: 400 });
  const slug = slugify(parsed.data.name);
  if (!slug) return Response.json({ error: "Category name must contain letters or numbers" }, { status: 400 });

  try {
    const category = await prisma.productCategory.update({
      where: { id },
      data: { name: parsed.data.name, slug },
      include: { _count: { select: { products: true } } },
    });
    await prisma.auditLog.create({
      data: { actorId: access.user.id, action: "CATEGORY_UPDATED", entity: "ProductCategory", entityId: id },
    });
    return Response.json({ category });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return Response.json({ error: "A category with this name already exists" }, { status: 409 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return Response.json({ error: "Category not found" }, { status: 404 });
    }
    throw error;
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const { id } = await context.params;
  const category = await prisma.productCategory.findUnique({
    where: { id },
    select: { id: true, _count: { select: { products: true } } },
  });
  if (!category) return Response.json({ error: "Category not found" }, { status: 404 });
  if (category._count.products) {
    return Response.json({ error: "Move or delete this category's products before deleting it" }, { status: 409 });
  }
  await prisma.productCategory.delete({ where: { id } });
  await prisma.auditLog.create({
    data: { actorId: access.user.id, action: "CATEGORY_DELETED", entity: "ProductCategory", entityId: id },
  });
  return Response.json({ deleted: true });
}
