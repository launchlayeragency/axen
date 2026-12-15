import { createHmac } from "node:crypto";
import { z } from "zod";

const verificationSchema = z.object({
  connected: z.boolean(),
  workerId: z.string().trim().min(1).max(128).optional(),
  accountCurrency: z.string().trim().min(1).max(16).optional(),
  accountType: z.string().trim().min(1).max(64).optional(),
  balance: z.number().finite().nonnegative().optional(),
  equity: z.number().finite().optional(),
  leverage: z.number().int().positive().optional(),
  error: z.string().trim().max(500).optional(),
});

function gatewayConfig() {
  const configuredUrl = process.env.MT5_GATEWAY_URL;
  const secret = process.env.MT5_GATEWAY_SECRET;
  if (!configuredUrl || !secret) return null;
  const url = new URL(configuredUrl);
  const isLocalDevelopment =
    process.env.NODE_ENV !== "production" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.username || url.password || (url.protocol !== "https:" && !isLocalDevelopment)) {
    throw new Error("MT5 gateway must use HTTPS and must not include URL credentials");
  }
  return { url: url.toString().replace(/\/$/, ""), secret };
}

async function gatewayRequest(path: string, body: Record<string, unknown>) {
  const config = gatewayConfig();
  if (!config) throw new Error("MT5 gateway is not configured");
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const payload = JSON.stringify(body);
  const signature = createHmac("sha256", config.secret)
    .update(`${timestamp}.${payload}`)
    .digest("hex");
  const response = await fetch(`${config.url}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Axen-Timestamp": timestamp,
      "X-Axen-Signature": signature,
    },
    body: payload,
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = typeof data?.error === "string" ? data.error : "MT5 gateway request failed";
    throw new Error(message);
  }
  return data;
}

export async function verifyMt5Account(input: {
  accountId: string;
  brokerName: string;
  serverName: string;
  loginNumber: string;
  tradingPassword: string;
}) {
  const result = verificationSchema.safeParse(await gatewayRequest("/v1/connections/verify", input));
  if (!result.success) throw new Error("MT5 gateway returned an invalid verification response");
  return result.data;
}

export async function disconnectMt5Account(input: {
  accountId: string;
  workerId: string | null;
}) {
  const result = z.object({ disconnected: z.boolean() }).safeParse(
    await gatewayRequest("/v1/connections/disconnect", input),
  );
  if (!result.success) throw new Error("MT5 gateway returned an invalid disconnect response");
  if (!result.data.disconnected) throw new Error("MT5 gateway could not disconnect the account");
}
