import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/customer-auth";
import { isAccountEmailConfigured, sendAccountEmail } from "@/lib/email";

const verifySchema = z.object({ token: z.string().min(20).max(256) });

export async function POST() {
  const access = await requireCustomer();
  if (access.response) return access.response;
  if (!isAccountEmailConfigured()) {
    return Response.json({ error: "Email verification is not configured. Please contact support." }, { status: 503 });
  }

  const user = await prisma.user.findUnique({
    where: { id: access.user.id },
    select: { id: true, name: true, email: true, emailVerified: true },
  });
  if (!user) return Response.json({ error: "Account not found" }, { status: 404 });
  if (user.emailVerified) return Response.json({ success: true });
  await prisma.emailVerificationToken.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } });
  const token = randomBytes(32).toString("base64url");
  await prisma.emailVerificationToken.create({
    data: { userId: user.id, tokenHash: createHash("sha256").update(token).digest("hex"), expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
  });
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  try {
    await sendAccountEmail({
      email: user.email,
      subject: "Verify your AXENTRALAB email",
      heading: `Hello ${user.name},`,
      message: "Verify this email address to secure your AXENTRALAB account.",
      actionUrl: `${origin}/verify-email?token=${encodeURIComponent(token)}`,
      actionLabel: "Verify email",
    });
  } catch (error) {
    console.error("Email verification delivery failed", error);
    return Response.json({ error: "Unable to send the verification email. Please try again later." }, { status: 502 });
  }
  return Response.json({ success: true });
}

export async function PATCH(request: Request) {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const parsed = verifySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid verification link" }, { status: 400 });
  const tokenHash = createHash("sha256").update(parsed.data.token).digest("hex");
  const verification = await prisma.emailVerificationToken.findUnique({ where: { tokenHash } });
  if (!verification || verification.usedAt || verification.expiresAt <= new Date()) {
    return Response.json({ error: "Verification link is invalid or expired" }, { status: 400 });
  }
  if (verification.userId !== access.user.id) {
    return Response.json({ error: "Verification link belongs to another account" }, { status: 403 });
  }
  await prisma.$transaction([
    prisma.user.update({ where: { id: verification.userId }, data: { emailVerified: new Date() } }),
    prisma.emailVerificationToken.update({ where: { id: verification.id }, data: { usedAt: new Date() } }),
  ]);
  return Response.json({ success: true });
}
