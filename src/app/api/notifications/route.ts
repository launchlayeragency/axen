import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/customer-auth";

const schema = z.object({
  id: z.string().min(1).max(64).optional(),
  read: z.boolean().default(true),
});

export async function GET() {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const notifications = await prisma.notification.findMany({
    where: { userId: access.user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return Response.json({ notifications });
}

export async function PATCH(request: Request) {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid notification update" }, { status: 400 });
  const result = await prisma.notification.updateMany({
    where: { userId: access.user.id, ...(parsed.data.id ? { id: parsed.data.id } : {}) },
    data: { read: parsed.data.read },
  });
  return Response.json({ updated: result.count });
}
