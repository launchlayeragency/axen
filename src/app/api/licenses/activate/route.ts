import { createHash } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { activateLicense } from "@/lib/license-activation";

const schema = z.object({
  licenseKey: z.string().regex(/^AXN-(?:[A-F0-9]{16}-){2}[A-F0-9]{16}$/i),
  accountNumber: z.string().trim().min(1).max(64),
  brokerServer: z.string().trim().max(120).optional(),
});

export async function POST(request: Request) {
  if (!process.env.DATABASE_URL) return Response.json({ error: "Database is not configured" }, { status: 503 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Activation details are invalid" }, { status: 400 });
  const keyHash = createHash("sha256").update(parsed.data.licenseKey.toUpperCase()).digest("hex");
  const license = await prisma.license.findUnique({ where: { keyHash }, select: { id: true } });
  if (!license) return Response.json({ error: "License key is invalid" }, { status: 404 });

  const result = await activateLicense({
    licenseId: license.id,
    accountNumber: parsed.data.accountNumber,
    brokerServer: parsed.data.brokerServer,
  });
  if ("error" in result) return Response.json({ error: result.error }, { status: result.status });
  return Response.json({ activated: true, activation: result.activation }, { status: 201 });
}
