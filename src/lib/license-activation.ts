import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function activateLicense(input: {
  licenseId: string;
  accountNumber: string;
  brokerServer?: string;
}) {
  return prisma.$transaction(async (transaction) => {
    const license = await transaction.license.findUnique({
      where: { id: input.licenseId },
      select: { id: true, status: true, activationLimit: true, expiresAt: true },
    });
    if (!license) return { error: "License key is invalid", status: 404 } as const;
    if (license.status === "REVOKED" || license.status === "SUSPENDED" || license.status === "EXPIRED") {
      return { error: "This license cannot be activated", status: 409 } as const;
    }
    if (license.expiresAt && license.expiresAt <= new Date()) {
      await transaction.license.update({ where: { id: license.id }, data: { status: "EXPIRED" } });
      return { error: "This license has expired", status: 409 } as const;
    }

    const existing = await transaction.licenseActivation.findFirst({
      where: {
        licenseId: license.id,
        accountNumber: input.accountNumber,
        deactivatedAt: null,
        ...(input.brokerServer ? { brokerServer: input.brokerServer } : {}),
      },
    });
    if (existing) return { activation: existing } as const;

    const activeCount = await transaction.licenseActivation.count({
      where: { licenseId: license.id, deactivatedAt: null },
    });
    if (activeCount >= license.activationLimit) {
      return { error: "This license has reached its activation limit", status: 409 } as const;
    }

    const activation = await transaction.licenseActivation.create({
      data: {
        licenseId: license.id,
        accountNumber: input.accountNumber,
        brokerServer: input.brokerServer || null,
        nonce: crypto.randomUUID(),
      },
    });
    await transaction.license.update({ where: { id: license.id }, data: { status: "ACTIVE" } });
    return { activation } as const;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
