import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";

const updateSchema = z.object({ status: z.enum(["OPEN", "IN_PROGRESS", "CLOSED"]).optional() });
const replySchema = z.object({ message: z.string().trim().min(1).max(5000) });

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const { id } = await context.params;
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !parsed.data.status) return Response.json({ error: "Choose a valid ticket status" }, { status: 400 });
  const updated = await prisma.supportTicket.updateMany({ where: { id }, data: { status: parsed.data.status } });
  if (!updated.count) return Response.json({ error: "Ticket not found" }, { status: 404 });
  const ticket = await prisma.supportTicket.findUniqueOrThrow({ where: { id } });
  await prisma.auditLog.create({
    data: { actorId: access.user.id, action: "SUPPORT_TICKET_STATUS_UPDATED", entity: "SupportTicket", entityId: id },
  });
  return Response.json({ ticket });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const { id } = await context.params;
  const parsed = replySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Reply cannot be empty" }, { status: 400 });
  const ticket = await prisma.supportTicket.findUnique({ where: { id }, select: { id: true, userId: true, subject: true } });
  if (!ticket) return Response.json({ error: "Ticket not found" }, { status: 404 });

  const message = await prisma.$transaction(async (transaction) => {
    const reply = await transaction.supportMessage.create({
      data: { ticketId: id, senderId: access.user.id, content: parsed.data.message },
    });
    await transaction.supportTicket.update({ where: { id }, data: { status: "IN_PROGRESS" } });
    if (ticket.userId) {
      await transaction.notification.create({
        data: { userId: ticket.userId, title: "Support replied", body: `There is a new reply on "${ticket.subject}".` },
      });
    }
    return reply;
  });
  await prisma.auditLog.create({
    data: { actorId: access.user.id, action: "SUPPORT_TICKET_REPLIED", entity: "SupportTicket", entityId: id },
  });
  return Response.json({ message }, { status: 201 });
}
