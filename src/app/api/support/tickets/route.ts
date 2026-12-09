import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/customer-auth";

const schema = z.object({
  subject: z.string().trim().min(4).max(160),
  message: z.string().trim().min(10).max(5000),
});

export async function GET() {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const tickets = await prisma.supportTicket.findMany({
    where: { userId: access.user.id },
    include: { messages: { orderBy: { createdAt: "asc" } } },
    orderBy: { updatedAt: "desc" },
  });
  return Response.json({ tickets });
}

export async function POST(request: Request) {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Ticket details are invalid" }, { status: 400 });
  const ticket = await prisma.supportTicket.create({
    data: {
      userId: access.user.id,
      subject: parsed.data.subject,
      message: parsed.data.message,
      messages: { create: { senderId: access.user.id, content: parsed.data.message } },
    },
    include: { messages: true },
  });
  return Response.json({ ticket }, { status: 201 });
}
