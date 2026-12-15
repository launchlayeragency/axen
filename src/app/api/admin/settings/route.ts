import { requireAdmin } from "@/lib/admin-auth";

export async function GET() {
  const access = await requireAdmin();
  if (access.response) return access.response;
  const has = (names: string[]) => names.every((name) => Boolean(process.env[name]));
  return Response.json({
    database: true,
    authentication: Boolean(process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 32),
    siteUrl: Boolean(process.env.NEXT_PUBLIC_SITE_URL),
    stripe: has(["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"]),
    paypal: has(["PAYPAL_CLIENT_ID", "PAYPAL_CLIENT_SECRET", "PAYPAL_WEBHOOK_ID"]),
    privateStorage: has(["S3_BUCKET", "S3_REGION", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY"]),
    receipts: has(["RESEND_API_KEY", "EMAIL_FROM"]),
    accountEmail: has(["RESEND_API_KEY", "EMAIL_FROM"]),
    mt5Gateway: has(["MT5_GATEWAY_URL", "MT5_GATEWAY_SECRET"]),
  });
}
