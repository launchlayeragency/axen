import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";

const schema = z.object({ name: z.string().trim().min(2).max(80) });

function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function GET() {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const categories = await prisma.productCategory.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: { name: "asc" },
  });
  return Response.json({ categories });
}

export async function POST(request: Request) {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Enter a valid category name" }, { status: 400 });
  const slug = slugify(parsed.data.name);
  if (!slug) return Response.json({ error: "Category name must contain letters or numbers" }, { status: 400 });

  try {
    const category = await prisma.productCategory.create({ data: { name: parsed.data.name, slug } });
    await prisma.auditLog.create({
      data: { actorId: access.user.id, action: "CATEGORY_CREATED", entity: "ProductCategory", entityId: category.id },
    });
    return Response.json({ category }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return Response.json({ error: "A category with this name already exists" }, { status: 409 });
    }
    throw error;
  }
}
