import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const adminRoles = new Set(["PRODUCT_MANAGER", "ADMIN", "SUPER_ADMIN"]);

export async function requireAdmin() {
  if (!process.env.DATABASE_URL) {
    return { response: Response.json({ error: "Database is not configured" }, { status: 503 }) };
  }

  const session = await getSession();
  if (!session?.userId) {
    return { response: Response.json({ error: "Authentication required" }, { status: 401 }) };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, role: true, suspended: true },
  });
  if (!user || user.suspended || !adminRoles.has(user.role)) {
    return { response: Response.json({ error: "Admin permission required" }, { status: 403 }) };
  }

  return { user };
}
