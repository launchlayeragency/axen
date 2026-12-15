import { prisma } from "@/lib/prisma";
import { connection } from "next/server";

export async function GET() {
  await connection();
  const timestamp = new Date().toISOString();
  if (!process.env.DATABASE_URL) {
    return Response.json({ status: "degraded", service: "axentralab", database: "unconfigured", timestamp }, { status: 503 });
  }
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json({ status: "ok", service: "axentralab", database: "connected", timestamp });
  } catch (error) {
    console.error("Database health check failed", error instanceof Error ? error.message : "Unknown database error");
    return Response.json({ status: "degraded", service: "axentralab", database: "unavailable", timestamp }, { status: 503 });
  }
}
