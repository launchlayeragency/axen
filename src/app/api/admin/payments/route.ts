import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";

export async function GET() {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const payments = await prisma.payment.findMany({
    select: {
      id: true, provider: true, status: true, amount: true, currency: true, createdAt: true, updatedAt: true,
      order: { select: { id: true, number: true, status: true, user: { select: { name: true, email: true } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return Response.json({ payments });
}
