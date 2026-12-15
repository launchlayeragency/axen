import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().trim().toLowerCase(),
  password: z.string().min(10).max(128),
});

export async function POST(request: Request) {
  if (!process.env.DATABASE_URL) return Response.json({ error: "Database is not configured" }, { status: 503 });
  if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) return Response.json({ error: "Authentication is not configured" }, { status: 503 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid registration data" }, { status: 400 });
  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) return Response.json({ error: "An account with this email already exists" }, { status: 409 });
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const user = await prisma.user.create({
    data: { name: parsed.data.name, email: parsed.data.email, passwordHash: passwordHash },
  });
  await createSession(user.id, user.role, user.sessionVersion);
  return Response.json({ id: user.id, name: user.name, email: user.email, role: user.role }, { status: 201 });
}
