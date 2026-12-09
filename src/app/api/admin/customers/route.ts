import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";

const updateSchema = z.object({
  userId: z.string().min(1).max(64),
  suspended: z.boolean(),
});

export async function GET() {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const customers = await prisma.user.findMany({
    where: { role: { in: ["CUSTOMER", "SUPPORT_AGENT"] } },
    select: {
      id: true, name: true, email: true, role: true, suspended: true, createdAt: true,
      _count: { select: { orders: true, licenses: true, supportTickets: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return Response.json({ customers });
}

export async function PATCH(request: Request) {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid customer update" }, { status: 400 });
  if (parsed.data.userId === access.user.id) {
    return Response.json({ error: "You cannot suspend your own account" }, { status: 400 });
  }
  const updated = await prisma.user.updateMany({
    where: { id: parsed.data.userId, role: { in: ["CUSTOMER", "SUPPORT_AGENT"] } },
    data: { suspended: parsed.data.suspended },
  });
  if (!updated.count) return Response.json({ error: "Customer not found" }, { status: 404 });
  await prisma.auditLog.create({
    data: {
      actorId: access.user.id,
      action: parsed.data.suspended ? "CUSTOMER_SUSPENDED" : "CUSTOMER_RESTORED",
      entity: "User",
      entityId: parsed.data.userId,
    },
  });
  return Response.json({ updated: true });
}
