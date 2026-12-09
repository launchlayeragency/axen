import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";

const schema = z.object({ action: z.enum(["suspend", "restore", "revoke", "reset-activations"]) });

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const { id } = await context.params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Choose a valid license action" }, { status: 400 });

  const license = await prisma.license.findUnique({ where: { id }, select: { id: true, status: true } });
  if (!license) return Response.json({ error: "License not found" }, { status: 404 });
  const action = parsed.data.action;
  if (license.status === "REVOKED" || license.status === "EXPIRED") {
    return Response.json({ error: "Revoked or expired licenses cannot be changed" }, { status: 409 });
  }
  if (action === "restore" && license.status !== "SUSPENDED") {
    return Response.json({ error: "Only suspended licenses can be restored" }, { status: 409 });
  }

  const updated = await prisma.$transaction(async (transaction) => {
    if (action === "reset-activations" || action === "restore") {
      await transaction.licenseActivation.updateMany({
        where: { licenseId: id, deactivatedAt: null },
        data: { deactivatedAt: new Date() },
      });
    }
    const status = action === "suspend" ? "SUSPENDED"
      : action === "revoke" ? "REVOKED"
        : "PENDING";
    return transaction.license.update({
      where: { id },
      data: { status, ...(action === "revoke" ? { revokedAt: new Date() } : {}) },
      select: { id: true, status: true },
    });
  });
  await prisma.auditLog.create({
    data: { actorId: access.user.id, action: `LICENSE_${action.toUpperCase().replaceAll("-", "_")}`, entity: "License", entityId: id },
  });
  return Response.json({ license: updated });
}
