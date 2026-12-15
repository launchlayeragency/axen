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

  let user;
  try {
    user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { id: true, email: true, name: true, role: true, suspended: true, sessionVersion: true },
    });
  } catch (error) {
    console.error("Customer authentication database query failed", error instanceof Error ? error.message : "Unknown database error");
    return { response: Response.json({ error: "Database temporarily unavailable" }, { status: 503 }) };
  }
  if (!user || user.suspended) {
    return { response: Response.json({ error: "Account is unavailable" }, { status: 403 }) };
  }
  if ((session.sessionVersion as number | undefined) !== undefined && session.sessionVersion !== user.sessionVersion) {
    return { response: Response.json({ error: "Session has expired" }, { status: 401 }) };
  }

  return { user };
}
