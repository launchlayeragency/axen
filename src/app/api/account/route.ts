import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/customer-auth";

const profileSchema = z.object({
  name: z.string().trim().min(2).max(100),
});

export async function GET() {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const user = await prisma.user.findUnique({
    where: { id: access.user.id },
    select: { id: true, name: true, email: true, emailVerified: true, totpEnabled: true, role: true, createdAt: true },
  });
  if (!user) return Response.json({ error: "Account not found" }, { status: 404 });
  return Response.json({ user });
}

export async function PATCH(request: Request) {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const parsed = profileSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid profile data" }, { status: 400 });
  const user = await prisma.user.update({
    where: { id: access.user.id },
    data: { name: parsed.data.name },
    select: { id: true, name: true, email: true, emailVerified: true, totpEnabled: true, role: true, createdAt: true },
  });
  return Response.json({ user });
}

export async function DELETE() {
  const access = await requireCustomer();
  if (access.response) return access.response;
  await prisma.user.update({
    where: { id: access.user.id },
    data: { suspended: true, sessionVersion: { increment: 1 } },
  });
  await prisma.notification.create({
    data: { userId: access.user.id, title: "Account deletion requested", body: "This account has been suspended. Contact support if this was not requested." },
  });
  return Response.json({ success: true });
}
