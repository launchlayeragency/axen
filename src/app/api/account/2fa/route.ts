import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/customer-auth";
import { createTotpSecret, decryptSecret, encryptSecret, totpOtpUri, verifyTotp } from "@/lib/account-security";

const enableSchema = z.object({ secret: z.string().min(16).max(64), code: z.string().regex(/^\d{6}$/) });
const disableSchema = z.object({ code: z.string().regex(/^\d{6}$/) });

export async function GET() {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const user = await prisma.user.findUnique({
    where: { id: access.user.id },
    select: { totpEnabled: true, email: true },
  });
  if (!user) return Response.json({ error: "Account not found" }, { status: 404 });
  return Response.json({ enabled: user.totpEnabled });
}

export async function POST() {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const user = await prisma.user.findUnique({ where: { id: access.user.id }, select: { email: true } });
  if (!user) return Response.json({ error: "Account not found" }, { status: 404 });
  const secret = createTotpSecret();
  return Response.json({
    secret,
    otpauthUrl: totpOtpUri(secret, user.email),
  });
}

export async function PUT(request: Request) {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const parsed = enableSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid two-factor setup" }, { status: 400 });
  if (!verifyTotp(parsed.data.secret, parsed.data.code)) {
    return Response.json({ error: "Invalid authenticator code" }, { status: 400 });
  }
  await prisma.user.update({
    where: { id: access.user.id },
    data: { totpEnabled: true, totpSecretEncrypted: encryptSecret(parsed.data.secret), sessionVersion: { increment: 1 } },
  });
  return Response.json({ enabled: true });
}

export async function DELETE(request: Request) {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const parsed = disableSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid two-factor data" }, { status: 400 });
  const user = await prisma.user.findUnique({
    where: { id: access.user.id },
    select: { totpEnabled: true, totpSecretEncrypted: true },
  });
  if (!user?.totpEnabled || !user.totpSecretEncrypted) return Response.json({ enabled: false });
  if (!verifyTotp(decryptSecret(user.totpSecretEncrypted), parsed.data.code)) {
    return Response.json({ error: "Invalid authenticator code" }, { status: 400 });
  }
  await prisma.user.update({
    where: { id: access.user.id },
    data: { totpEnabled: false, totpSecretEncrypted: null, sessionVersion: { increment: 1 } },
  });
  return Response.json({ enabled: false });
}
