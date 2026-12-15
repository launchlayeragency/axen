import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isAccountEmailConfigured, sendAccountEmail } from "@/lib/email";

const schema = z.object({ email: z.email().trim().toLowerCase() });

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Enter a valid email address" }, { status: 400 });
  if (!isAccountEmailConfigured()) {
    return Response.json({ error: "Password recovery email is not configured. Please contact support." }, { status: 503 });
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email }, select: { id: true, name: true } });
  if (user) {
    await prisma.passwordResetToken.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } });
    const token = randomBytes(32).toString("base64url");
    await prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash: createHash("sha256").update(token).digest("hex"), expiresAt: new Date(Date.now() + 60 * 60 * 1000) },
    });
    const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
    await sendAccountEmail({
      email: parsed.data.email,
      subject: "Reset your AXENTRALAB password",
      heading: `Hello ${user.name},`,
      message: "We received a password reset request. This link expires in one hour.",
      actionUrl: `${origin}/reset-password?token=${encodeURIComponent(token)}`,
      actionLabel: "Reset password",
    }).catch((error) => console.error("Password reset email failed", error));
  }
  return Response.json({ success: true });
}
