import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";

export async function GET() {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const orders = await prisma.order.findMany({
    include: {
      user: { select: { id: true, name: true, email: true } },
      items: { include: { product: { select: { name: true, slug: true } } } },
      payments: { select: { provider: true, status: true, amount: true, currency: true, createdAt: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return Response.json({ orders });
}
