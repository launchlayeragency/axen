import { PrismaClient } from "@prisma/client";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());
const email = process.argv[2]?.trim().toLowerCase();
if (!email || !process.env.DATABASE_URL) {
  console.error("Usage: npm run admin:promote -- user@example.com (with DATABASE_URL configured)");
  process.exitCode = 1;
} else {
  const prisma = new PrismaClient();
  try {
    const user = await prisma.user.update({
      where: { email },
      data: { role: "SUPER_ADMIN" },
      select: { email: true, role: true },
    });
    console.log(`Promoted ${user.email} to ${user.role}.`);
  } catch (error) {
    console.error("Could not promote account. Verify that it exists and the database is migrated.", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
