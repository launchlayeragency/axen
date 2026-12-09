import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/customer-auth";
import { activateLicense } from "@/lib/license-activation";

const schema = z.object({
  accountNumber: z.string().trim().min(1).max(64),
  brokerServer: z.string().trim().max(120).optional(),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const { id } = await context.params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Enter a valid trading account" }, { status: 400 });

  const owned = await prisma.license.findFirst({
    where: { id, userId: access.user.id },
    select: { id: true },
  });
  if (!owned) return Response.json({ error: "License not found" }, { status: 404 });
  const result = await activateLicense({ licenseId: id, ...parsed.data });

  if ("error" in result) return Response.json({ error: result.error }, { status: result.status });
  return Response.json({ activation: result.activation }, { status: 201 });
}
