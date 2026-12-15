import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/customer-auth";
import { decryptSecret } from "@/lib/account-security";
import { verifyMt5Account } from "@/lib/mt5-gateway";

export async function POST(request: Request) {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const { pathname } = new URL(request.url);
  const id = pathname.split("/")[3];
  if (!z.string().cuid().safeParse(id).success) {
    return Response.json({ error: "Invalid MT5 account" }, { status: 400 });
  }
  const account = await prisma.mt5Account.findFirst({
    where: { id, userId: access.user.id },
  });
  if (!account) return Response.json({ error: "MT5 account not found" }, { status: 404 });
  if (!account.tradingPasswordEncrypted) {
    return Response.json({ error: "Trading password was revoked. Connect the account again." }, { status: 409 });
  }

  try {
    const result = await verifyMt5Account({
      accountId: account.id,
      brokerName: account.brokerName,
      serverName: account.serverName,
      loginNumber: account.loginNumber,
      tradingPassword: decryptSecret(account.tradingPasswordEncrypted),
    });
    if (!result.connected) {
      const updated = await prisma.mt5Account.update({
        where: { id: account.id },
        data: { status: "ERROR", lastError: result.error ?? "The MT5 account could not be verified" },
      });
      return Response.json({ account: publicVerificationAccount(updated), error: updated.lastError }, { status: 422 });
    }
    const updated = await prisma.mt5Account.update({
      where: { id: account.id },
      data: {
        status: "CONNECTED",
        workerId: result.workerId ?? null,
        accountCurrency: result.accountCurrency ?? null,
        accountType: result.accountType ?? null,
        balance: result.balance ?? null,
        equity: result.equity ?? null,
        leverage: result.leverage ?? null,
        lastConnectedAt: new Date(),
        lastVerifiedAt: new Date(),
        lastError: null,
      },
    });
    return Response.json({ account: publicVerificationAccount(updated) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to verify MT5 account";
    await prisma.mt5Account.update({ where: { id: account.id }, data: { status: "ERROR", lastError: message } }).catch(() => null);
    return Response.json({ error: message }, { status: 503 });
  }
}

function publicVerificationAccount(account: {
  id: string;
  brokerName: string;
  serverName: string;
  loginNumber: string;
  accountCurrency: string | null;
  accountType: string | null;
  leverage: number | null;
  balance: unknown;
  equity: unknown;
  status: string;
  workerId: string | null;
  lastConnectedAt: Date | null;
  lastVerifiedAt: Date | null;
  lastError: string | null;
  createdAt: Date;
}) {
  return {
    id: account.id,
    brokerName: account.brokerName,
    serverName: account.serverName,
    loginNumber: account.loginNumber,
    accountCurrency: account.accountCurrency,
    accountType: account.accountType,
    leverage: account.leverage,
    balance: account.balance === null || account.balance === undefined ? null : Number(account.balance),
    equity: account.equity === null || account.equity === undefined ? null : Number(account.equity),
    status: account.status,
    lastConnectedAt: account.lastConnectedAt,
    lastVerifiedAt: account.lastVerifiedAt,
    lastError: account.lastError,
    createdAt: account.createdAt,
  };
}
