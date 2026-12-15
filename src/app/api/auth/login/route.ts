import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { decryptSecret, verifyTotp } from "@/lib/account-security";

const schema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1).max(128),
  totpCode: z.string().trim().regex(/^\d{6}$/).optional(),
});

export async function POST(request: Request) {
  if (!process.env.DATABASE_URL) return Response.json({ error: "Database is not configured" }, { status: 503 });
  if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) return Response.json({ error: "Authentication is not configured" }, { status: 503 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid login data" }, { status: 400 });
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || user.suspended || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return Response.json({ error: "Invalid email or password" }, { status: 401 });
  }
  if (user.totpEnabled) {
    if (!parsed.data.totpCode || !user.totpSecretEncrypted) {
      return Response.json({ error: "Two-factor authentication code required", twoFactorRequired: true }, { status: 403 });
    }
    const secret = decryptSecret(user.totpSecretEncrypted);
    if (!verifyTotp(secret, parsed.data.totpCode)) {
      return Response.json({ error: "Invalid two-factor authentication code", twoFactorRequired: true }, { status: 403 });
    }
  }
  await createSession(user.id, user.role, user.sessionVersion);
  return Response.json({ id: user.id, name: user.name, email: user.email, role: user.role });
}
