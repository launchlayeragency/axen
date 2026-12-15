import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/customer-auth";

const schema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(10).max(128),
});

export async function PATCH(request: Request) {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid password data" }, { status: 400 });
  const user = await prisma.user.findUnique({
    where: { id: access.user.id },
    select: { passwordHash: true },
  });
  if (!user || !(await bcrypt.compare(parsed.data.currentPassword, user.passwordHash))) {
    return Response.json({ error: "Current password is incorrect" }, { status: 400 });
  }
  await prisma.user.update({
    where: { id: access.user.id },
    data: {
      passwordHash: await bcrypt.hash(parsed.data.newPassword, 12),
      sessionVersion: { increment: 1 },
    },
  });
  return Response.json({ success: true });
}
