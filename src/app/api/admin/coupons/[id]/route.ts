import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";

const patchSchema = z.object({ active: z.boolean() });

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const { id } = await context.params;
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid coupon update" }, { status: 400 });
  const coupon = await prisma.coupon.update({ where: { id }, data: { active: parsed.data.active } });
  await prisma.auditLog.create({
    data: { actorId: access.user.id, action: "COUPON_STATUS_UPDATED", entity: "Coupon", entityId: id },
  });
  return Response.json({ coupon });
}
