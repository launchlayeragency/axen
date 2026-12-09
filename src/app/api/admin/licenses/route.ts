import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";

export async function GET() {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const licenses = await prisma.license.findMany({
    select: {
      id: true, keyLastFour: true, status: true, activationLimit: true, expiresAt: true, createdAt: true,
      user: { select: { name: true, email: true } },
      product: { select: { name: true } },
      activations: {
        where: { deactivatedAt: null },
        select: { accountNumber: true, brokerServer: true, activatedAt: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return Response.json({ licenses });
}
