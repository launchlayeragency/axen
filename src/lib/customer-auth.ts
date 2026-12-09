import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function requireCustomer() {
  if (!process.env.DATABASE_URL) {
    return { response: Response.json({ error: "Database is not configured" }, { status: 503 }) };
  }

  const session = await getSession();
  if (!session?.userId) {
    return { response: Response.json({ error: "Authentication required" }, { status: 401 }) };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, role: true, suspended: true },
  });
  if (!user || user.suspended) {
    return { response: Response.json({ error: "Account is unavailable" }, { status: 403 }) };
  }

  return { user };
}
