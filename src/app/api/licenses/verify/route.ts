import { createHash } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  licenseKey: z.string().regex(/^AXN-(?:[A-F0-9]{16}-){2}[A-F0-9]{16}$/i),
  accountNumber: z.string().trim().min(1).max(64),
  brokerServer: z.string().trim().max(120).optional(),
});

export async function POST(request: Request) {
  if (!process.env.DATABASE_URL) return Response.json({ error: "Database is not configured" }, { status: 503 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ valid: false }, { status: 400 });
  const keyHash = createHash("sha256").update(parsed.data.licenseKey.toUpperCase()).digest("hex");
  const license = await prisma.license.findUnique({
    where: { keyHash },
    select: { id: true, status: true, expiresAt: true },
  });
  if (!license || license.status !== "ACTIVE" || (license.expiresAt && license.expiresAt <= new Date())) {
    return Response.json({ valid: false });
  }
  const activation = await prisma.licenseActivation.findFirst({
    where: {
      licenseId: license.id,
      accountNumber: parsed.data.accountNumber,
      deactivatedAt: null,
      ...(parsed.data.brokerServer ? { brokerServer: parsed.data.brokerServer } : {}),
    },
    select: { id: true },
  });
  return Response.json({ valid: Boolean(activation) });
}
