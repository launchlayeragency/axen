import { requireCustomer } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";
import { decryptLicenseKey } from "@/lib/payment-fulfillment";

export async function GET() {
  const access = await requireCustomer();
  if (access.response) return access.response;

  const licenses = await prisma.license.findMany({
    where: { userId: access.user.id },
    include: {
      product: { select: { name: true, slug: true } },
      activations: { where: { deactivatedAt: null }, orderBy: { activatedAt: "desc" } },
    },
    orderBy: { createdAt: "desc" },
  });
  return Response.json({
    licenses: licenses.map((license) => ({
      id: license.id,
      product: license.product,
      key: decryptLicenseKey(license.keyEncrypted),
      keyLastFour: license.keyLastFour,
      status: license.status,
      activationLimit: license.activationLimit,
      expiresAt: license.expiresAt,
      activations: license.activations,
    })),
  });
}
