import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/customer-auth";

const schema = z.object({ message: z.string().trim().min(1).max(5000) });

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const access = await requireCustomer();
  if (access.response) return access.response;

  const { id } = await context.params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Reply cannot be empty" }, { status: 400 });

  const ticket = await prisma.supportTicket.findFirst({
    where: { id, userId: access.user.id },
    select: { id: true },
  });
  if (!ticket) return Response.json({ error: "Ticket not found" }, { status: 404 });

  const message = await prisma.$transaction(async (transaction) => {
    const reply = await transaction.supportMessage.create({
      data: { ticketId: ticket.id, senderId: access.user.id, content: parsed.data.message },
    });
    await transaction.supportTicket.update({
      where: { id: ticket.id },
      data: { status: "OPEN" },
    });
    return reply;
  });

  return Response.json({ message }, { status: 201 });
}
