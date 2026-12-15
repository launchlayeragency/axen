import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/customer-auth";
import { encryptSecret } from "@/lib/account-security";
import { disconnectMt5Account, verifyMt5Account } from "@/lib/mt5-gateway";

const createSchema = z.object({
  brokerName: z.string().trim().min(2).max(100),
  serverName: z.string().trim().min(2).max(128),
  loginNumber: z.string().trim().regex(/^\d{1,32}$/),
  tradingPassword: z.string().min(1).max(128),
});

function publicAccount(account: {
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

export async function GET() {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const accounts = await prisma.mt5Account.findMany({
    where: { userId: access.user.id },
    orderBy: { createdAt: "desc" },
  });
  return Response.json({ accounts: accounts.map(publicAccount) });
}

export async function POST(request: Request) {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid MT5 account data" }, { status: 400 });

  let accountId: string | null = null;
  try {
    const account = await prisma.mt5Account.upsert({
      where: {
        userId_serverName_loginNumber: {
          userId: access.user.id,
          serverName: parsed.data.serverName,
          loginNumber: parsed.data.loginNumber,
        },
      },
      create: {
        userId: access.user.id,
        brokerName: parsed.data.brokerName,
        serverName: parsed.data.serverName,
        loginNumber: parsed.data.loginNumber,
        tradingPasswordEncrypted: encryptSecret(parsed.data.tradingPassword),
        status: "CONNECTING",
      },
      update: {
        brokerName: parsed.data.brokerName,
        tradingPasswordEncrypted: encryptSecret(parsed.data.tradingPassword),
        status: "CONNECTING",
        lastError: null,
      },
    });
    accountId = account.id;

    const result = await verifyMt5Account({
      accountId: account.id,
      brokerName: parsed.data.brokerName,
      serverName: parsed.data.serverName,
      loginNumber: parsed.data.loginNumber,
      tradingPassword: parsed.data.tradingPassword,
    });

    if (!result.connected) {
      const updated = await prisma.mt5Account.update({
        where: { id: account.id },
        data: { status: "ERROR", lastError: result.error ?? "The MT5 account could not be verified" },
      });
      await prisma.auditLog.create({
        data: { actorId: access.user.id, action: "MT5_CONNECTION_FAILED", entity: "MT5_ACCOUNT", entityId: account.id },
      });
      return Response.json({ account: publicAccount(updated), error: updated.lastError }, { status: 422 });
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
    await prisma.$transaction([
      prisma.auditLog.create({
        data: { actorId: access.user.id, action: "MT5_CONNECTION_VERIFIED", entity: "MT5_ACCOUNT", entityId: account.id },
      }),
      prisma.notification.create({
        data: { userId: access.user.id, title: "MT5 account connected", body: `${parsed.data.brokerName} account ${parsed.data.loginNumber} was verified successfully.` },
      }),
    ]);
    return Response.json({ account: publicAccount(updated) }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to connect to MT5";
    if (accountId) {
      await prisma.mt5Account.update({
        where: { id: accountId },
        data: { status: "ERROR", lastError: message },
      }).catch(() => null);
    }
    return Response.json({ error: message }, { status: 503 });
  }
}

export async function DELETE(request: Request) {
  const access = await requireCustomer();
  if (access.response) return access.response;
  const parsed = z.object({ id: z.string().cuid() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid MT5 account" }, { status: 400 });
  const account = await prisma.mt5Account.findFirst({
    where: { id: parsed.data.id, userId: access.user.id },
  });
  if (!account) return Response.json({ error: "MT5 account not found" }, { status: 404 });

  try {
    await disconnectMt5Account({ accountId: account.id, workerId: account.workerId });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to disconnect MT5 account";
    await prisma.mt5Account.update({ where: { id: account.id }, data: { status: "ERROR", lastError: message } });
    return Response.json({ error: message }, { status: 502 });
  }

  await prisma.$transaction([
    prisma.mt5Account.update({
      where: { id: account.id },
      data: {
        status: "DISCONNECTED",
        workerId: null,
        tradingPasswordEncrypted: null,
        lastError: null,
      },
    }),
    prisma.auditLog.create({
      data: { actorId: access.user.id, action: "MT5_ACCOUNT_DISCONNECTED", entity: "MT5_ACCOUNT", entityId: account.id },
    }),
    prisma.notification.create({
      data: { userId: access.user.id, title: "MT5 account disconnected", body: `${account.brokerName} account ${account.loginNumber} was disconnected.` },
    }),
  ]);
  return Response.json({ success: true });
}
