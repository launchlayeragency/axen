import { requireCustomer } from "@/lib/customer-auth";

export async function GET() {
  if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) {
    return Response.json({ error: "Authentication is not configured" }, { status: 503 });
  }

  const access = await requireCustomer();
  if (access.response) return access.response;

  return Response.json({
    user: {
      name: access.user.name,
      role: access.user.role,
    },
  });
}
